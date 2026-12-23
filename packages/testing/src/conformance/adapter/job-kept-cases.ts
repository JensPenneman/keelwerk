import type { PurgedJob, StoredJobSpec, WireError } from '@keelwerk/core';
import { conformanceScopes } from '@keelwerk/data/conformance';
import { describe, expect, test } from 'vitest';
import type { ConformanceSubject } from './conformance-subject.ts';
import { jobStoreHelpers } from './job-store-helpers.ts';

const { tenantA, tenantB } = conformanceScopes;

const down: WireError = {
  kind: 'unavailable',
  code: 'core.unavailable',
  message: 'down',
  retryable: true,
  requestId: 'r',
};

/**
 * The erasure's read of the jobs its purge kept (14.7.5 step 5a, `keptForPrincipals`), against every
 * adapter: a job of any principal and any queue of the two lists, running or in the state a commit
 * after the purge left it in, is answered with what it runs, in any order; a job of another
 * principal, of another queue, an effect job, an erasure job and a job of another scope never.
 */
export function jobKeptCases(subject: Pick<ConformanceSubject, 'run' | 'clock'>): void {
  const { take, enqueue, finish, only, numbered } = jobStoreHelpers(subject);
  const now = (): Temporal.Instant => subject.clock?.now() ?? Temporal.Now.instant();
  const by = (principalId: string, n: number, over: Partial<StoredJobSpec> = {}): StoredJobSpec =>
    numbered(n, { principal: { resolver: 'conf', principalId }, ...over });
  const queues = ['commands', 'timers'];
  const kept = (ids: readonly string[]) =>
    subject.run(tenantA, (unit) => unit.jobs.keptForPrincipals(ids, queues));
  const purgeThenKept = (ids: readonly string[]) =>
    subject.run(tenantA, async (unit) => ({
      purged: await unit.jobs.purgeForPrincipals(ids, queues),
      kept: await unit.jobs.keptForPrincipals(ids, queues),
    }));
  const inputs = (jobs: readonly PurgedJob[]): readonly unknown[] =>
    jobs.map((job) => ('input' in job.run ? job.run.input : null));

  describe('job purge: the jobs it kept (14.7.5)', () => {
    test('after the purge the running job of the principal is answered with what it runs, and no job the purge does not reach', async () => {
      await enqueue([by('gone', 1)]);
      const running = only(await take('w1', { limit: 1 }));
      await enqueue([
        by('gone', 2),
        by('kept', 3),
        by('gone', 4, { queue: 'reactions' }),
        by('gone', 5, { kind: 'effect', run: { executor: 'mail.smtp', effect: 'e5' } }),
        by('gone', 6, { run: { action: 'core.eraseSubject', input: 6, commandId: 'erase-6' } }),
      ]);
      await enqueue([by('gone', 7)], tenantB);
      const after = await purgeThenKept(['gone']);
      expect(inputs(after.purged)).toEqual([2]);
      expect(after.kept).toEqual([{ queue: 'commands', run: { action: 'a', input: 1 } }]);
      expect(await finish(running, 'w1', { kind: 'succeeded' })).toBe(true);
      expect(await kept(['gone'])).toEqual([]);
    });

    test('a job of the principal that settled after the purge read it is answered in its new state too', async () => {
      await enqueue([by('gone', 1)]);
      const running = only(await take('w1', { limit: 1 }));
      expect((await purgeThenKept(['gone'])).purged).toEqual([]);
      const at = now().add({ hours: 1 });
      expect(await finish(running, 'w1', { kind: 'retry', at, error: down })).toBe(true);
      expect(await statesOf()).toEqual(['scheduled']);
      expect(await kept(['gone'])).toEqual([{ queue: 'commands', run: { action: 'a', input: 1 } }]);
    });

    test('a job of the principal that died after the purge read it is answered as a dead letter', async () => {
      await enqueue([by('gone', 1)]);
      const running = only(await take('w1', { limit: 1 }));
      expect((await purgeThenKept(['gone'])).purged).toEqual([]);
      expect(await finish(running, 'w1', { kind: 'dead', error: down })).toBe(true);
      expect(await statesOf()).toEqual(['dead']);
      expect(await kept(['gone'])).toEqual([{ queue: 'commands', run: { action: 'a', input: 1 } }]);
    });

    test('a job of the principal given back after the purge read it is answered as available', async () => {
      await enqueue([by('gone', 1)]);
      const running = only(await take('w1', { limit: 1 }));
      expect((await purgeThenKept(['gone'])).purged).toEqual([]);
      const back = await subject.run({ level: 'namespace', reason: 'conformance' }, (unit) =>
        unit.jobs.release([running.attempt], 'w1'),
      );
      expect(back).toEqual([running.attempt]);
      expect(await statesOf()).toEqual(['available']);
      expect(await kept(['gone'])).toEqual([{ queue: 'commands', run: { action: 'a', input: 1 } }]);
    });

    test('a FIFO follower of the principal that a commit queued after the purge read it is answered as waiting', async () => {
      const lane = { key: { value: 'k', onConflict: 'append' }, ordering: 'fifo-per-key' } as const;
      await enqueue([by('gone', 1, lane)]);
      only(await take('w1', { limit: 1 }));
      expect((await purgeThenKept(['gone'])).purged).toEqual([]);
      await enqueue([by('gone', 2, lane)]);
      expect(await statesOf()).toEqual(['running', 'waiting']);
      expect([...inputs(await kept(['gone']))].sort()).toEqual([1, 2]);
    });

    test('a kept job is answered with what it runs as stored, its command id included', async () => {
      await enqueue([by('gone', 1, { run: { action: 'a', input: 1, commandId: 'c-1' } })]);
      only(await take('w1', { limit: 1 }));
      expect((await purgeThenKept(['gone'])).kept).toEqual([
        { queue: 'commands', run: { action: 'a', input: 1, commandId: 'c-1' } },
      ]);
    });

    test('the kept jobs of every principal of the list are answered, whatever its place in the list', async () => {
      await enqueue([by('last', 1), by('first', 2), by('middle', 3), by('other', 4)]);
      expect(await take('w1', { limit: 4 })).toHaveLength(4);
      const after = await purgeThenKept(['first', 'middle', 'last']);
      expect(after.purged).toEqual([]);
      expect([...inputs(after.kept)].sort()).toEqual([1, 2, 3]);
    });

    test('a kept timer of the principal, a job of the second queue of the list, is answered', async () => {
      await enqueue([by('gone', 1, { queue: 'timers' })]);
      only(await take('w1', { limit: 1, queue: 'timers' }));
      expect((await purgeThenKept(['gone'])).kept).toEqual([
        { queue: 'timers', run: { action: 'a', input: 1 } },
      ]);
    });
  });

  /** The states of the kept jobs of tenantA, lowest id first (`inspect`). */
  async function statesOf(): Promise<readonly unknown[]> {
    const jobs = await subject.run(tenantA, (unit) => unit.jobs.inspect({ limit: 10 }));
    return jobs.map((job) => job.kept?.state);
  }
}
