import { defineCheck } from './define-check.ts';
import type { DeploymentCheck } from './deployment-check.ts';
import { findingOf } from './finding-of.ts';

/**
 * Dead letters: jobs that ran out of attempts run no more until replayed or discarded. One warning
 * per namespace and queue that holds any, in the order the reader gave them.
 */
export const deadLettersCheck: DeploymentCheck = defineCheck({
  group: 'dead-letters',
  name: 'dead letters',
  needs: ['deadLetters'],
  judge: ({ deadLetters }) =>
    deadLetters.map(({ namespace, queue, dead }) =>
      findingOf(
        'dead-letters',
        'warning',
        `${namespace} ${queue}`,
        `${dead} dead ${dead === 1 ? 'job' : 'jobs'} in the queue ${queue} of the namespace ${namespace}: they run no more until replayed`,
        `run keelwerk jobs list --queue ${queue} to see why, then keelwerk jobs replay <id> once the cause is fixed, or keelwerk jobs discard <id>`,
      ),
    ),
});
