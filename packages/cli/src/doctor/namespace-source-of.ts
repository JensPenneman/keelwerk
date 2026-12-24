import type { DataAdapter, NamespaceRef, Unit } from '@keelwerk/core';
import type { CliHost } from '../context/cli-host.ts';
import { doctorReadBounds } from './doctor-read-bounds.ts';
import { unanswered } from './unanswered.ts';
import { withinDeadline } from './within-deadline.ts';

/** What doctor reads one namespace of a placement through: a read-only namespace-scope unit. */
export interface NamespaceSource {
  read<T>(fn: (unit: Unit) => Promise<T>): Promise<T>;
}

/**
 * One namespace read through one adapter: every read is its own read-only namespace-scope unit
 * (reason `doctor`) with the statement time limit of the bounds, and doctor waits for it no
 * longer than the deadline of the bounds.
 */
export function namespaceSourceOf(
  adapter: DataAdapter,
  namespace: NamespaceRef,
  schedule: CliHost['schedule'],
): NamespaceSource {
  return {
    read: (fn) =>
      withinDeadline(
        schedule,
        adapter.unit(namespace, { level: 'namespace', reason: 'doctor' }, fn, {
          readOnly: true,
          timeoutMs: doctorReadBounds.unitTimeoutMs,
        }),
        unanswered,
      ),
  };
}
