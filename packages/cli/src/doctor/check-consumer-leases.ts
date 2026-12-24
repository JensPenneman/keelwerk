import { agoOf } from './ago-of.ts';
import { defineCheck } from './define-check.ts';
import type { DeploymentCheck } from './deployment-check.ts';
import { findingOf } from './finding-of.ts';
import { processGoneAfterMs } from './process-gone-after-ms.ts';

/**
 * Consumer leases: a lease that ran out more than the time a process is presumed gone ago has no
 * process that holds it. One note per such consumer; a held or just-expired lease says nothing.
 */
export const consumerLeasesCheck: DeploymentCheck = defineCheck({
  group: 'consumer-leases',
  name: 'consumer leases',
  needs: ['consumerLeases'],
  judge: ({ consumerLeases }) =>
    consumerLeases
      .filter(({ expiredForMs }) => expiredForMs > processGoneAfterMs)
      .map(({ namespace, consumer, expiredForMs }) =>
        findingOf(
          'consumer-leases',
          'note',
          `${namespace} ${consumer}`,
          `no process has held the lease of the consumer ${consumer} in the namespace ${namespace} for ${agoOf(expiredForMs)}: no worker runs it, or it was removed from the code`,
          'start a work process that runs the consumers worker; a removed consumer keeps its lease row, which keelwerk does not remove yet',
        ),
      ),
});
