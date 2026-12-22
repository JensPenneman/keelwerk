import { errors } from '../errors/errors.ts';
import type { JobReference } from '../jobs/job-reference.ts';
import { isJobId } from '../storage/is-job-id.ts';
import type { JobRecord } from '../storage/job-record.ts';
import type { QueueSource } from './queue-source.ts';
import { sourceOfNamespace } from './source-of-namespace.ts';

async function recordOf(source: QueueSource, id: string): Promise<JobRecord | undefined> {
  const [record] = await source.handle.adapter.unit(
    source.namespace,
    { level: 'namespace', reason: 'inspect' },
    (unit) => unit.jobs.inspect({ id, limit: 1 }),
    { readOnly: true },
  );
  return record;
}

/**
 * With `namespace`: that source (`not_found` when no source has that namespace id) and what its store holds of
 * `id`. Without: the one source whose store holds `id` (a kept row or a history row); `validation`
 * when none or several do, the message naming the namespace ids that do, sorted, and nothing of the
 * job. One read-only namespace unit per source (`inspect({ id, limit: 1 })`).
 */
export async function resolveJobReference(
  sources: readonly QueueSource[],
  reference: JobReference,
): Promise<{ readonly source: QueueSource; readonly record: JobRecord | undefined }> {
  const { namespace, id } = reference;
  if (!isJobId(id)) {
    throw errors.validation('A job id is a whole number from 1 to 9223372036854775807.');
  }
  if (namespace !== undefined) {
    const source = sourceOfNamespace(sources, namespace);
    return { source, record: await recordOf(source, id) };
  }
  const holders: { readonly source: QueueSource; readonly record: JobRecord }[] = [];
  const answers = await Promise.all(
    sources.map(async (source) => ({ source, record: await recordOf(source, id) })),
  );
  for (const answer of answers) {
    if (answer.record !== undefined) holders.push({ source: answer.source, record: answer.record });
  }
  const [only, ...others] = holders;
  if (only !== undefined && others.length === 0) return only;
  if (only === undefined) {
    throw errors.validation(`No namespace holds the job ${id}.`);
  }
  const names = holders.map((holder) => holder.source.namespace.id).sort();
  throw errors.validation(
    `The job id ${id} is held by several namespaces (${names.join(', ')}); name one with the namespace.`,
  );
}
