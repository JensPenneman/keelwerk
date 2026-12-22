import { errors } from '../errors/errors.ts';
import type { QueueSource } from './queue-source.ts';

/** The source of `namespace`; `not_found` when no source has that namespace id. */
export function sourceOfNamespace(sources: readonly QueueSource[], namespace: string): QueueSource {
  const source = sources.find((candidate) => candidate.namespace.id === namespace);
  if (source === undefined) throw errors.not_found(`The namespace ${namespace} is not known.`);
  return source;
}
