import { errors } from '../errors/errors.ts';
import type { DataAdapter } from '../storage/data-adapter.ts';
import type { NamespaceRef } from '../storage/namespace-ref.ts';
import type { Unit } from '../storage/unit.ts';
import type { QueuePauses } from './queue-pauses.ts';

function pausesOf(unit: Unit): NonNullable<Unit['pauses']> {
  if (unit.pauses === undefined) {
    throw errors.unsupported('The control adapter has no queue pauses.');
  }
  return unit.pauses;
}

/**
 * `ControlStore.pauses`: every call runs in its own deployment-scope unit of the control namespace
 * (`list` and `listAll` read-only); `unsupported` when the adapter's unit has no `pauses`.
 */
export function createControlPauses(adapter: DataAdapter, namespace: NamespaceRef): QueuePauses {
  return {
    list: (queue) =>
      adapter.unit(namespace, { level: 'deployment' }, (unit) => pausesOf(unit).list(queue), {
        readOnly: true,
      }),
    listAll: (limit) =>
      adapter.unit(namespace, { level: 'deployment' }, (unit) => pausesOf(unit).listAll(limit), {
        readOnly: true,
      }),
    pause: (pause) =>
      adapter.unit(namespace, { level: 'deployment' }, (unit) => pausesOf(unit).pause(pause)),
    resume: (key) =>
      adapter.unit(namespace, { level: 'deployment' }, (unit) => pausesOf(unit).resume(key)),
  };
}
