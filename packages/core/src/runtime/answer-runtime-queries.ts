import { metrics } from '@opentelemetry/api';
import { changedFields } from '../api-versions/changed-fields.ts';
import { utcDayOf } from '../api-versions/utc-day-of.ts';
import type { ControlStore } from '../control/control-store.ts';
import { findControlRows } from '../control/find-control-rows.ts';
import { coreApiVersions } from '../core-module/core-api-versions.ts';
import { errors } from '../errors/errors.ts';
import { KeelwerkError } from '../errors/keelwerk-error.ts';
import { createFlagTelemetry } from '../flags/create-flag-telemetry.ts';
import { evaluateClientFlag } from '../flags/evaluate-client-flag.ts';
import { flagClientIdOf } from '../flags/flag-client-id-of.ts';
import type { Invocation } from '../invoker/invocation.ts';
import type { Invoker } from '../invoker/invoker.ts';
import type { InvokerOptions } from '../invoker/invoker-options.ts';
import type { Outcome } from '../invoker/outcome.ts';
import type { Clock } from '../kernel/clock.ts';
import { compositionReport } from '../surface/composition-report.ts';
import { deriveSurface } from '../surface/derive-surface.ts';
import { answerApiUsage } from './answer-api-usage.ts';
import { answerCapabilities } from './answer-capabilities.ts';
import { answerConsumerList } from './answer-consumer-list.ts';
import { answerJobQueries } from './answer-job-queries.ts';
import { answerMe } from './answer-me.ts';
import { jobQueries } from './job-queries.ts';
import { jobSourcesOf } from './job-sources-of.ts';
import { relationReach } from './relation-reach.ts';
import { runtimeAnswered } from './runtime-answered.ts';
import type { ServedApp } from './served-app.ts';

type Introspection = 'public' | 'operator' | undefined;

async function introspectionOf(store: ControlStore, backendId: string): Promise<Introspection> {
  const [row] = await findControlRows(store, 'core.backend', { id: backendId });
  const config = row?.config;
  if (typeof config !== 'object' || config === null) return undefined;
  const core = Reflect.get(config, 'core');
  const setting =
    typeof core === 'object' && core !== null ? Reflect.get(core, 'introspection') : undefined;
  return setting === 'public' || setting === 'operator' ? setting : undefined;
}

/**
 * Wraps the invoker so `core.introspect`, `core.composition`, `core.me`, `core.capabilities`,
 * `core.flag.evaluate`, `core.apiUsage` and the four job queries (`core.jobStats`, `core.jobLanes`,
 * `core.jobList`, `core.jobExplanation`) and `core.consumerList` are answered from the app the
 * session runs in (16.2.5, 16.2.6; a deployment-scope session answers from the one app only when
 * the process serves exactly one): the pipeline authorises them as any query, the handler is a
 * placeholder, and the answer replaces its output. The backend setting
 * `config.core.introspection` makes the surface `public` (anonymous callers too) or `operator`
 * only; without it the rule of the core module decides (any signed-in principal).
 */
export function answerRuntimeQueries(
  inner: Invoker,
  served: ReadonlyMap<string, ServedApp>,
  store: ControlStore,
  clock: Clock,
  options: Pick<
    InvokerOptions,
    'directory' | 'placement' | 'control' | 'flagProviders' | 'targeting' | 'log' | 'meter'
  >,
): Invoker {
  const telemetry = createFlagTelemetry(options.meter ?? metrics.getMeter('keelwerk'));
  return {
    ...inner,
    invoke: async <I, O>(inv: Invocation<I>): Promise<Outcome<O>> => {
      if (!runtimeAnswered.has(inv.action)) {
        return inner.invoke<I, O>(inv);
      }
      const opened =
        inv.session === undefined
          ? await inner.open(inv.carrier, { signal: inv.signal })
          : ({ ok: true, value: inv.session } as const);
      if (!opened.ok) return opened;
      const session = opened.value;
      // The raw `inv.input` is read, not the input after validation and version translation: a
      // later API version that renames a member of such an action's input needs the translated
      // input here, or the older name is silently ignored.
      const answer =
        inv.action === 'core.apiUsage'
          ? (input: unknown) => answerApiUsage(store, input, utcDayOf(clock.now()))
          : jobQueries.has(inv.action)
            ? (input: unknown) =>
                answerJobQueries(inv.action, input, {
                  store,
                  served,
                  placement: options.placement,
                  clock,
                })
            : inv.action === 'core.consumerList'
              ? async () => answerConsumerList(await jobSourcesOf(store, served, options.placement))
              : undefined;
      if (answer !== undefined) {
        const outcome = await inner.invoke<I, O>({ ...inv, session });
        if (!outcome.ok) return outcome;
        try {
          return { ...outcome, value: (await answer(inv.input)) as O };
        } catch (error) {
          if (error instanceof KeelwerkError) return { ok: false, error };
          throw error;
        }
      }
      const sole =
        served.size === 1 && session.app === 'core' ? [...served.values()][0] : undefined;
      const app = served.get(session.app) ?? sole;
      if (inv.action === 'core.me' || inv.action === 'core.capabilities') {
        // The operator endpoint of a process serving several apps answers for the core itself.
        // Both are public and describe the caller only, so at the operator endpoint (a
        // deployment-scope session, which the backend-scope gate refuses) they skip the pipeline.
        const outcome: Outcome<O> =
          session.scope.level === 'deployment'
            ? { ok: true, value: undefined as O }
            : await inner.invoke<I, O>({ ...inv, session });
        if (!outcome.ok) return outcome;
        const registry = app?.registry ?? store.registry;
        const value =
          inv.action === 'core.me'
            ? await answerMe(
                session.principal,
                session.scope,
                registry,
                relationReach(options, session.scope, registry),
                changedFields(registry, app?.source.api, session.apiVersion),
              )
            : answerCapabilities(
                app === undefined ? coreApiVersions : app.source.api,
                app?.head ?? coreApiVersions.dates.at(-1) ?? '',
                clock.now().toZonedDateTimeISO('UTC').toPlainDate().toString(),
              );
        return { ...outcome, value: value as O };
      }
      if (app === undefined) {
        return {
          ok: false,
          error: errors.unavailable(`The process does not serve app "${session.app}".`),
        };
      }
      const { principal, scope } = session;
      if (inv.action === 'core.introspect' && scope.level !== 'deployment') {
        const setting = await introspectionOf(store, scope.backendId);
        if (setting === 'operator' && principal.kind !== 'operator') {
          return { ok: false, error: errors.forbidden('The surface is for operators only.') };
        }
        if (setting === 'public' && principal.kind === 'anonymous') {
          return { ok: true, value: deriveSurface(app.source, session.apiVersion).surface as O };
        }
      }
      const outcome = await inner.invoke<I, O>({ ...inv, session });
      if (!outcome.ok) return outcome;
      if (inv.action === 'core.flag.evaluate') {
        try {
          const document = await evaluateClientFlag({
            registry: app.registry,
            key: (inv.input as { readonly key: string }).key,
            scope,
            principal,
            clientId: flagClientIdOf(inv.carrier),
            providers: options.flagProviders ?? [],
            targeting: options.targeting,
            telemetry,
            log: options.log,
          });
          return { ...outcome, value: document as O };
        } catch (error) {
          if (error instanceof KeelwerkError) return { ok: false, error };
          throw error;
        }
      }
      const value =
        inv.action === 'core.introspect'
          ? deriveSurface(app.source, session.apiVersion).surface
          : compositionReport(app.source.registry);
      return { ...outcome, value: value as O };
    },
  };
}
