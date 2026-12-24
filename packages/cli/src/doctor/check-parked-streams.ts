import { defineCheck } from './define-check.ts';
import type { DeploymentCheck } from './deployment-check.ts';
import { doctorReadBounds } from './doctor-read-bounds.ts';
import { findingOf } from './finding-of.ts';

/**
 * Parked streams: a stream a consumer parked skips its later events until it is unparked. One
 * warning per namespace and consumer; when a namespace held more streams than the bound, one note
 * says that doctor counted the first of them.
 */
export const parkedStreamsCheck: DeploymentCheck = defineCheck({
  group: 'parked-streams',
  name: 'parked streams',
  needs: ['parkedStreams'],
  judge: ({ parkedStreams }) => [
    ...parkedStreams.counts.map(({ namespace, consumer, streams }) =>
      findingOf(
        'parked-streams',
        'warning',
        `${namespace} ${consumer}`,
        `${streams} ${streams === 1 ? 'stream' : 'streams'} parked for the consumer ${consumer} in the namespace ${namespace}: their later events are skipped until they are unparked`,
        'run keelwerk consumers list --parked to see each error, fix the cause, then keelwerk consumers unpark it on the process that runs the consumer, or redeploy with the fix',
      ),
    ),
    ...(parkedStreams.more
      ? [
          findingOf(
            'parked-streams',
            'note',
            'parked streams',
            `more than ${doctorReadBounds.pageSize} streams are parked in a namespace; doctor counted the first ${doctorReadBounds.pageSize}`,
            'run keelwerk consumers list --parked',
          ),
        ]
      : []),
  ],
});
