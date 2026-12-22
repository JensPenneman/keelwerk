import { backendScopeIds } from '../control/backend-scope-ids.ts';
import type { ControlStore } from '../control/control-store.ts';
import { findControlRows } from '../control/find-control-rows.ts';
import { presumedGoneAfterMs } from '../control/presumed-gone-after-ms.ts';
import type { JobLanesDocument } from '../core-module/job-lanes-document.ts';
import type { JobListDocument } from '../core-module/job-list-document.ts';
import type { JobStatsDocument } from '../core-module/job-stats-document.ts';
import { errors } from '../errors/errors.ts';
import type { InvokerOptions } from '../invoker/invoker-options.ts';
import type { Clock } from '../kernel/clock.ts';
import type { JobRecord, KeptJob } from '../storage/job-record.ts';
import { explainJob } from '../worker/explain-job.ts';
import { jobStatsOf } from '../worker/job-stats-of.ts';
import { resolveJobReference } from '../worker/resolve-job-reference.ts';
import { sourceOfNamespace } from '../worker/source-of-namespace.ts';
import { jobExplanationDocumentOf } from './job-explanation-document-of.ts';
import { jobRecordDocumentOf } from './job-record-document-of.ts';
import { jobSourcesOf } from './job-sources-of.ts';
import type { ServedApp } from './served-app.ts';

const lanesDefault = 20;
const listDefault = 100;

type Input = {
  readonly queue?: string | undefined;
  readonly namespace?: string | undefined;
  readonly backendId?: string | undefined;
  readonly state?: KeptJob['state'] | undefined;
  readonly limit?: number | undefined;
  readonly id?: string | undefined;
};

/**
 * The highest revision of the live processes that are ready and work; undefined when none is. A
 * process silent for `presumedGoneAfterMs` is presumed gone (19.1); a row without an instant
 * heartbeat counts as live, the rule of the connect phase.
 */
async function workerRevision(
  store: ControlStore,
  now: Temporal.Instant,
): Promise<number | undefined> {
  const rows = await findControlRows(store, 'core.process', { state: 'ready' });
  const live = (beat: unknown) =>
    !(beat instanceof Temporal.Instant) ||
    now.epochMilliseconds - beat.epochMilliseconds < presumedGoneAfterMs;
  const revisions = rows
    .filter(
      (row) => Array.isArray(row.roles) && row.roles.includes('work') && live(row.heartbeatAt),
    )
    .map((row) => Number(row.revision));
  return revisions.length === 0 ? undefined : Math.max(...revisions);
}

function numeric(a: string, b: string): number {
  return a.length - b.length || (a < b ? -1 : a > b ? 1 : 0);
}

/**
 * The answers of the four job queries over `jobSourcesOf` (validated input of the head version):
 * an unknown `namespace` is `not_found`. jobStats: `jobStatsOf` (scopeIds from `backendScopeIds`).
 * jobLanes and jobList: `lanes`/`inspect` per source with `limit + 1`, merged (lanes busiest first,
 * jobs in source order then id), cut at `limit`, `truncated` when more. jobExplanation:
 * `resolveJobReference`, `explainJob` with the pauses of the job's queue (none when the queue keeps
 * no row) and `workers.revision` the highest revision of the live `core.process` rows in state
 * `ready` with role `work` (`workerRevision`; absent when none); capabilities are not judged (D5).
 * `internal` for any other action.
 */
export async function answerJobQueries(
  action: string,
  input: unknown,
  context: {
    readonly store: ControlStore;
    readonly served: ReadonlyMap<string, ServedApp>;
    readonly placement: InvokerOptions['placement'];
    readonly clock: Clock;
  },
): Promise<unknown> {
  const { store, served, placement, clock } = context;
  const query = (input ?? {}) as Input;
  const sources = await jobSourcesOf(store, served, placement);
  switch (action) {
    case 'core.jobStats': {
      const scopeIds =
        query.backendId === undefined ? undefined : await backendScopeIds(store, query.backendId);
      const perSource = await jobStatsOf(
        query.namespace === undefined ? sources : [sourceOfNamespace(sources, query.namespace)],
        {
          ...(query.queue === undefined ? {} : { queue: query.queue }),
          ...(scopeIds === undefined ? {} : { scopeIds }),
        },
      );
      return {
        items: perSource.flatMap((entry) =>
          entry.stats.map((stats) => ({
            namespace: entry.namespace,
            ...stats,
            nextDueAt: stats.nextDueAt?.toString() ?? null,
          })),
        ),
      } satisfies JobStatsDocument;
    }
    case 'core.jobLanes': {
      const limit = query.limit ?? lanesDefault;
      const perSource = await Promise.all(
        (query.namespace === undefined
          ? sources
          : [sourceOfNamespace(sources, query.namespace)]
        ).map(async (source) => ({
          namespace: source.namespace.id,
          lanes: await source.handle.adapter.unit(
            source.namespace,
            { level: 'namespace', reason: 'inspect' },
            (unit) =>
              unit.jobs.lanes({
                ...(query.queue === undefined ? {} : { queue: query.queue }),
                limit: limit + 1,
              }),
            { readOnly: true },
          ),
        })),
      );
      const merged = perSource
        .flatMap((entry) => entry.lanes.map((lane) => ({ namespace: entry.namespace, lane })))
        .sort(
          (a, b) =>
            b.lane.due - a.lane.due ||
            b.lane.running - a.lane.running ||
            b.lane.queued - a.lane.queued ||
            numeric(a.lane.id, b.lane.id) ||
            a.namespace.localeCompare(b.namespace),
        );
      return {
        items: merged.slice(0, limit).map(({ namespace, lane: { id, ...rest } }) => ({
          id,
          namespace,
          ...rest,
          oldestDueAt: rest.oldestDueAt?.toString() ?? null,
        })),
        truncated: merged.length > limit,
      } satisfies JobLanesDocument;
    }
    case 'core.jobList': {
      const limit = query.limit ?? listDefault;
      const perSource = await Promise.all(
        (query.namespace === undefined
          ? sources
          : [sourceOfNamespace(sources, query.namespace)]
        ).map(async (source) => ({
          namespace: source.namespace.id,
          records: await source.handle.adapter.unit(
            source.namespace,
            { level: 'namespace', reason: 'inspect' },
            (unit) =>
              unit.jobs.inspect({
                ...(query.queue === undefined ? {} : { queue: query.queue }),
                states: [query.state ?? 'dead'],
                limit: limit + 1,
              }),
            { readOnly: true },
          ),
        })),
      );
      const items = perSource.flatMap((entry) =>
        entry.records.flatMap((record: JobRecord) => {
          const document = jobRecordDocumentOf(record, entry.namespace);
          return document === null ? [] : [document];
        }),
      );
      return {
        items: items.slice(0, limit),
        truncated: items.length > limit,
      } satisfies JobListDocument;
    }
    case 'core.jobExplanation': {
      const id = String(query.id);
      const { source, record } = await resolveJobReference(sources, {
        namespace: query.namespace,
        id,
      });
      const now = clock.now();
      const revision = await workerRevision(store, now);
      const explanation = explainJob({
        record,
        namespaceId: source.namespace.id,
        pauses: record === undefined ? [] : await store.pauses.list(record.queue),
        workers: revision === undefined ? {} : { revision },
        now,
      });
      return jobExplanationDocumentOf(explanation, record, id, source.namespace.id);
    }
    default:
      throw errors.internal(`${action} is no job query.`);
  }
}
