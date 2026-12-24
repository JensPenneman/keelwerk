import { describe, expect, test } from 'vitest';
import { absent } from '../../src/doctor/absent.ts';
import { agoOf } from '../../src/doctor/ago-of.ts';
import { consumerLeasesCheck } from '../../src/doctor/check-consumer-leases.ts';
import { deadLettersCheck } from '../../src/doctor/check-dead-letters.ts';
import { parkedStreamsCheck } from '../../src/doctor/check-parked-streams.ts';
import { pausedQueuesCheck } from '../../src/doctor/check-paused-queues.ts';
import type { DeploymentCheck } from '../../src/doctor/deployment-check.ts';
import type { DeploymentFacts } from '../../src/doctor/deployment-facts.ts';
import { known } from '../../src/doctor/known.ts';
import { runDeploymentChecks } from '../../src/doctor/run-deployment-checks.ts';
import { factsOf } from '../support/facts-of.ts';

const run = (check: DeploymentCheck, over: Partial<DeploymentFacts>) =>
  runDeploymentChecks([check], factsOf(over));

describe('the dead letters check', () => {
  test('a dead job is a warning per namespace and queue, with the jobs commands as the fix', () => {
    const found = run(deadLettersCheck, {
      deadLetters: known([
        { namespace: 'main/library', queue: 'mail', dead: 2 },
        { namespace: 'main/library', queue: 'sms', dead: 1 },
      ]),
    });
    expect(found).toEqual([
      {
        check: 'dead-letters',
        severity: 'warning',
        subject: 'main/library mail',
        message:
          '2 dead jobs in the queue mail of the namespace main/library: they run no more until replayed',
        fix: 'run keelwerk jobs list --queue mail to see why, then keelwerk jobs replay <id> once the cause is fixed, or keelwerk jobs discard <id>',
      },
      {
        check: 'dead-letters',
        severity: 'warning',
        subject: 'main/library sms',
        message:
          '1 dead job in the queue sms of the namespace main/library: they run no more until replayed',
        fix: 'run keelwerk jobs list --queue sms to see why, then keelwerk jobs replay <id> once the cause is fixed, or keelwerk jobs discard <id>',
      },
    ]);
  });
});

describe('the parked streams check', () => {
  test('a parked stream is a warning per namespace and consumer; more than the bound adds one note', () => {
    const counts = [
      { namespace: 'main/library', consumer: 'search-index', streams: 3 },
      { namespace: 'main/shop', consumer: 'billing', streams: 1 },
    ];
    expect(run(parkedStreamsCheck, { parkedStreams: known({ counts, more: false }) })).toEqual([
      {
        check: 'parked-streams',
        severity: 'warning',
        subject: 'main/library search-index',
        message:
          '3 streams parked for the consumer search-index in the namespace main/library: their later events are skipped until they are unparked',
        fix: 'run keelwerk consumers list --parked to see each error, fix the cause, then keelwerk consumers unpark it on the process that runs the consumer, or redeploy with the fix',
      },
      {
        check: 'parked-streams',
        severity: 'warning',
        subject: 'main/shop billing',
        message:
          '1 stream parked for the consumer billing in the namespace main/shop: their later events are skipped until they are unparked',
        fix: 'run keelwerk consumers list --parked to see each error, fix the cause, then keelwerk consumers unpark it on the process that runs the consumer, or redeploy with the fix',
      },
    ]);
    const more = run(parkedStreamsCheck, { parkedStreams: known({ counts: [], more: true }) });
    expect(more).toEqual([
      {
        check: 'parked-streams',
        severity: 'note',
        subject: 'parked streams',
        message: 'more than 500 streams are parked in a namespace; doctor counted the first 500',
        fix: 'run keelwerk consumers list --parked',
      },
    ]);
  });
});

describe('the consumer leases check', () => {
  const lease = (expiredForMs: number) =>
    run(consumerLeasesCheck, {
      consumerLeases: known([
        { namespace: 'main/library', consumer: 'search-index', expiredForMs },
      ]),
    });

  test('a lease that ran out more than 30 seconds ago is a note; a held or just-expired lease says nothing', () => {
    expect(lease(30_001)).toEqual([
      {
        check: 'consumer-leases',
        severity: 'note',
        subject: 'main/library search-index',
        message: `no process has held the lease of the consumer search-index in the namespace main/library for ${agoOf(30_001)}: no worker runs it, or it was removed from the code`,
        fix: 'start a work process that runs the consumers worker; a removed consumer keeps its lease row, which keelwerk does not remove yet',
      },
    ]);
    expect(lease(30_000)).toEqual([]);
    expect(lease(-5_000)).toEqual([]);
  });

  test('the time reads in seconds, minutes and hours', () => {
    expect([
      agoOf(30_001),
      agoOf(119_999),
      agoOf(120_000),
      agoOf(7_199_999),
      agoOf(7_200_000),
    ]).toEqual(['30 seconds', '119 seconds', '2 minutes', '119 minutes', '2 hours']);
  });
});

describe('the paused queues check', () => {
  const by = { kind: 'operator', id: 'op-1', via: 'cli' } as const;
  const pausedAt = Temporal.Instant.from('2026-12-20T08:00:00Z');
  const pause = (namespaceId: string | null, scopeId: string | null) => ({
    namespaceId,
    queue: 'mail',
    scopeId,
    pausedBy: by,
    reason: 'provider outage',
    pausedAt,
  });

  test('each pause is a note naming its namespace, scope, time, actor and reason, with the resume command for exactly its key', () => {
    const found = run(pausedQueuesCheck, {
      pausedQueues: known({
        pauses: [
          pause(null, null),
          pause('ns-1', null),
          pause(null, 'sc-1'),
          pause('ns-1', 'sc-1'),
        ],
        more: false,
      }),
    });
    const since = 'since 2026-12-20T08:00:00Z by operator: provider outage';
    expect(
      found.map(({ severity, subject, message, fix }) => [severity, subject, message, fix]),
    ).toEqual([
      [
        'note',
        'mail',
        `the queue mail is paused in every namespace ${since}`,
        'run keelwerk jobs resume mail when its work may run again',
      ],
      [
        'note',
        'mail',
        `the queue mail is paused in the namespace ns-1 ${since}`,
        'run keelwerk jobs resume mail --namespace ns-1 when its work may run again',
      ],
      [
        'note',
        'mail',
        `the queue mail is paused in every namespace for the scope sc-1 ${since}`,
        'run keelwerk jobs resume mail --scope sc-1 when its work may run again',
      ],
      [
        'note',
        'mail',
        `the queue mail is paused in the namespace ns-1 for the scope sc-1 ${since}`,
        'run keelwerk jobs resume mail --namespace ns-1 --scope sc-1 when its work may run again',
      ],
    ]);
  });

  test('more pauses than the bound add one note', () => {
    expect(run(pausedQueuesCheck, { pausedQueues: known({ pauses: [], more: true }) })).toEqual([
      {
        check: 'paused-queues',
        severity: 'note',
        subject: 'paused queues',
        message: 'more than 500 queue pauses are stored; doctor listed the first 500',
        fix: 'resume the pauses that are no longer needed, then run doctor again',
      },
    ]);
  });
});

describe('the facts of the work checks are absent', () => {
  test('each check is not checked with the reason of its fact', () => {
    const reason = (name: string) => `${name} unread`;
    const cases = [
      [deadLettersCheck, 'deadLetters'],
      [parkedStreamsCheck, 'parkedStreams'],
      [consumerLeasesCheck, 'consumerLeases'],
      [pausedQueuesCheck, 'pausedQueues'],
    ] as const;
    for (const [check, fact] of cases) {
      const found = run(check, { [fact]: absent(reason(fact), 'read it') });
      expect(found.map((finding) => [finding.severity, finding.message, finding.fix])).toEqual([
        ['not-checked', reason(fact), 'read it'],
      ]);
    }
  });
});
