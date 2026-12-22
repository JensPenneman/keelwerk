import { expect, test } from 'vitest';
import type { WireError } from '../errors/wire-error.ts';
import type { QueuePause } from '../jobs/queue-pause.ts';
import type { JobFinish, JobRecord, KeptJob } from '../storage/job-record.ts';
import { explainJob } from './explain-job.ts';

const now = Temporal.Instant.from('2026-11-19T10:00:00Z');
const earlier = Temporal.Instant.from('2026-11-19T09:00:00Z');
const later = Temporal.Instant.from('2026-11-19T11:00:00Z');
const down: WireError = {
  kind: 'unavailable',
  code: 'core.unavailable',
  message: 'down',
  retryable: true,
  requestId: 'r',
};

function kept(over: Partial<KeptJob> = {}): KeptJob {
  return {
    scope: { level: 'deployment' },
    state: 'available',
    run: { action: 'a.b' },
    principal: { resolver: 'system', principalId: 'p' },
    causation: {},
    build: { id: 'b1', revision: 1 },
    key: null,
    ordering: 'none',
    runAt: earlier,
    createdAt: earlier,
    startedAt: null,
    attempt: 0,
    worker: null,
    leaseUntil: null,
    lostLeases: 0,
    deadLetter: null,
    lane: { id: '1', capabilities: [], priority: 'normal', cap: 4, running: 0 },
    group: null,
    ...over,
  };
}

function record(over: Partial<KeptJob> = {}, finished: JobFinish | null = null): JobRecord {
  return { id: '7', scopeId: 's1', queue: 'commands', kind: 'action', kept: kept(over), finished };
}

function finishedWith(outcome: JobFinish['outcome'], error: WireError | null = null): JobFinish {
  return { outcome, attempts: 1, startedAt: earlier, finishedAt: now, error };
}

function pause(over: Partial<QueuePause> = {}): QueuePause {
  return {
    namespaceId: null,
    queue: 'commands',
    scopeId: null,
    pausedBy: { kind: 'user', id: 'op', via: 'conf' },
    reason: 'maintenance',
    pausedAt: earlier,
    ...over,
  };
}

function explain(
  recordOf: JobRecord | undefined,
  over: Partial<Parameters<typeof explainJob>[0]> = {},
) {
  return explainJob({
    record: recordOf,
    namespaceId: 'ns1',
    pauses: [],
    workers: {},
    now,
    ...over,
  });
}

test('scheduled, waiting, running and dead answer their members', () => {
  expect(explain(record({ state: 'scheduled', runAt: later }))).toEqual({
    state: 'scheduled',
    dueAt: later,
  });
  expect(explain(record({ state: 'waiting', key: 'chain' }))).toEqual({
    state: 'waiting',
    behindKey: 'chain',
  });
  expect(
    explain(record({ state: 'running', worker: 'w1', leaseUntil: later, attempt: 1 })),
  ).toEqual({ state: 'running', worker: 'w1', leaseUntil: later });
  expect(explain(record({ state: 'dead' }, finishedWith('dead', down)))).toEqual({
    state: 'dead',
    error: down,
  });
});

test('a dead letter whose history row is gone answers the purged error', () => {
  expect(explain(record({ state: 'dead' }))).toEqual({
    state: 'dead',
    error: {
      kind: 'internal',
      code: 'core.internal',
      message: 'The history row of this dead letter was purged.',
      retryable: false,
      requestId: '',
    },
  });
});

test('no record, a cancelled and a succeeded history answer gone', () => {
  const finishedOnly = (outcome: JobFinish['outcome']): JobRecord => ({
    id: '7',
    scopeId: 's1',
    queue: 'commands',
    kind: 'action',
    kept: null,
    finished: finishedWith(outcome),
  });
  expect(explain(undefined)).toEqual({ state: 'gone' });
  expect(explain(finishedOnly('cancelled'))).toEqual({ state: 'gone' });
  expect(explain(finishedOnly('succeeded'))).toEqual({ state: 'gone', outcome: 'succeeded' });
  expect(explain(finishedOnly('failed'))).toEqual({ state: 'gone', outcome: 'failed' });
  expect(explain(finishedOnly('dead'))).toEqual({ state: 'gone', outcome: 'dead' });
});

test("a pause of the namespace, of the deployment or of the job's scope answers paused; one of another namespace, queue or scope does not", () => {
  const waitingFor = (pauses: readonly QueuePause[]) => {
    const explanation = explain(record(), { pauses });
    return explanation.state === 'available' ? explanation.waitingFor : explanation.state;
  };
  expect(waitingFor([pause()])).toBe('paused');
  expect(waitingFor([pause({ namespaceId: 'ns1' })])).toBe('paused');
  expect(waitingFor([pause({ scopeId: 's1' })])).toBe('paused');
  expect(waitingFor([pause({ namespaceId: 'ns1', scopeId: 's1' })])).toBe('paused');
  expect(waitingFor([pause({ namespaceId: 'ns2' })])).toBe('slot');
  expect(waitingFor([pause({ queue: 'timers' })])).toBe('slot');
  expect(waitingFor([pause({ scopeId: 's2' })])).toBe('slot');
  expect(explain(record(), { pauses: [pause()] })).toEqual({
    state: 'available',
    waitingFor: 'paused',
    detail: 'the queue "commands" is paused',
  });
  expect(explain(record(), { pauses: [pause({ scopeId: 's1' })] })).toEqual({
    state: 'available',
    waitingFor: 'paused',
    detail: 'the queue "commands" is paused for the scope s1',
  });
});

test('capability, revision, cap, rate and group each answer their kind with numbers in detail', () => {
  expect(
    explain(record({ lane: { ...kept().lane, capabilities: ['smtp-out'] } }), {
      workers: { capabilitySets: [''] },
    }),
  ).toEqual({
    state: 'available',
    waitingFor: 'capability',
    detail: 'no worker takes the capability set "smtp-out"',
  });
  expect(
    explain(record({ build: { id: 'b', revision: 5 } }), { workers: { revision: 3 } }),
  ).toEqual({
    state: 'available',
    waitingFor: 'revision',
    detail: 'enqueued at revision 5; the workers run up to 3',
  });
  expect(explain(record({ lane: { ...kept().lane, cap: 4, running: 4 } }))).toEqual({
    state: 'available',
    waitingFor: 'cap',
    detail: 'its lane runs 4 of its cap 4',
  });
  expect(
    explain(record({ group: { id: 'mx', concurrency: null, running: 0, blockedUntil: later } })),
  ).toEqual({
    state: 'available',
    waitingFor: 'rate',
    detail: `group "mx" is blocked until ${later.toString()}`,
  });
  expect(
    explain(record({ group: { id: 'mx', concurrency: 2, running: 2, blockedUntil: null } })),
  ).toEqual({
    state: 'available',
    waitingFor: 'group',
    detail: 'group "mx" runs 2 of 2',
  });
});

test('the first holding reason wins in take order', () => {
  const everything = record({
    build: { id: 'b', revision: 5 },
    lane: { id: '1', capabilities: ['smtp-out'], priority: 'normal', cap: 1, running: 1 },
    group: { id: 'mx', concurrency: 1, running: 1, blockedUntil: later },
  });
  const workers = { capabilitySets: [''], revision: 3 };
  const kind = (over: Partial<Parameters<typeof explainJob>[0]>) => {
    const explanation = explain(everything, over);
    return explanation.state === 'available' ? explanation.waitingFor : explanation.state;
  };
  expect(kind({ workers, pauses: [pause()] })).toBe('paused');
  expect(kind({ workers })).toBe('capability');
  expect(kind({ workers: { revision: 3 } })).toBe('revision');
  expect(kind({})).toBe('cap');
  const noCap = record({
    lane: { id: '1', capabilities: [], priority: 'normal', cap: 4, running: 0 },
    group: { id: 'mx', concurrency: 1, running: 1, blockedUntil: later },
  });
  expect(explain(noCap)).toMatchObject({ waitingFor: 'rate' });
  const noRate = record({ group: { id: 'mx', concurrency: 1, running: 1, blockedUntil: earlier } });
  expect(explain(noRate)).toMatchObject({ waitingFor: 'group' });
});

test('nothing holding answers slot', () => {
  expect(explain(record())).toEqual({
    state: 'available',
    waitingFor: 'slot',
    detail: `due since ${earlier.toString()}; it waits for a free worker slot`,
  });
  expect(
    explain(record({ group: { id: 'mx', concurrency: 3, running: 1, blockedUntil: null } }), {
      workers: { capabilitySets: [''], revision: 1 },
    }),
  ).toMatchObject({ waitingFor: 'slot' });
});

test('left-out workers members are not judged', () => {
  const heavy = record({
    build: { id: 'b', revision: 9 },
    lane: { id: '1', capabilities: ['smtp-out'], priority: 'normal', cap: 4, running: 0 },
  });
  expect(explain(heavy, { workers: {} })).toMatchObject({ waitingFor: 'slot' });
  expect(explain(heavy, { workers: { revision: 9 } })).toMatchObject({ waitingFor: 'slot' });
  expect(explain(heavy, { workers: { capabilitySets: ['smtp-out'] } })).toMatchObject({
    waitingFor: 'slot',
  });
});
