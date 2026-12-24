import { defineCheck } from './define-check.ts';
import type { DeploymentCheck } from './deployment-check.ts';
import { doctorReadBounds } from './doctor-read-bounds.ts';
import { findingOf } from './finding-of.ts';

/**
 * Paused queues (S-121): a paused queue starts no job for its key until it is resumed. One note per
 * pause, naming where it holds and the command that resumes exactly that key; when more pauses are
 * stored than doctor lists, one note says so.
 */
export const pausedQueuesCheck: DeploymentCheck = defineCheck({
  group: 'paused-queues',
  name: 'paused queues',
  needs: ['pausedQueues'],
  judge: ({ pausedQueues }) => [
    ...pausedQueues.pauses.map(({ queue, namespaceId, scopeId, pausedAt, pausedBy, reason }) =>
      findingOf(
        'paused-queues',
        'note',
        queue,
        `the queue ${queue} is paused ${namespaceId === null ? 'in every namespace' : `in the namespace ${namespaceId}`}${scopeId === null ? '' : ` for the scope ${scopeId}`} since ${pausedAt} by ${pausedBy.kind}: ${reason}`,
        `run keelwerk jobs resume ${queue}${namespaceId === null ? '' : ` --namespace ${namespaceId}`}${scopeId === null ? '' : ` --scope ${scopeId}`} when its work may run again`,
      ),
    ),
    ...(pausedQueues.more
      ? [
          findingOf(
            'paused-queues',
            'note',
            'paused queues',
            `more than ${doctorReadBounds.pageSize} queue pauses are stored; doctor listed the first ${doctorReadBounds.pageSize}`,
            'resume the pauses that are no longer needed, then run doctor again',
          ),
        ]
      : []),
  ],
});
