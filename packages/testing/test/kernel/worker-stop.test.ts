import type { Job } from '@keelwerk/core';
import { describe, expect, test, vi } from 'vitest';
import { gate } from './support/job-spy.ts';
import {
  acmeScope,
  askCloseAll,
  enqueueAll,
  jobOf,
  jobSpecOf,
  lendBook,
  lines,
  ownQueue,
  startWatched,
  statsOf,
} from './support/worker-kit.ts';

/** A job of a queue only the held workers slot, so nothing wakes it: the test drains it by hand. */
async function enqueueHeld(runtime: Awaited<ReturnType<typeof startWatched>>['runtime']) {
  await lendBook(runtime, 'Dune');
  await runtime.adapter.unit(runtime.namespace, acmeScope(runtime), (unit) =>
    unit.jobs.enqueue(
      jobOf(runtime, {
        queue: 'held',
        run: {
          action: 'loans.openDesk',
          input: { desk: 'north' },
          commandId: '00000000-0000-7000-8000-000000000001',
        },
        principal: { resolver: 'test.principal', principalId: 'bea' },
      }),
    ),
  );
}

describe('stop drains the workers within its deadline', () => {
  test('a job that settles before the deadline is completed and nothing is abandoned', async () => {
    const log = lines();
    const { runtime, spy } = await startWatched({
      workers: { queues: ['held'] },
      logger: log.logger,
    });
    await enqueueHeld(runtime);
    const door = gate(1);
    spy.hold = door;
    const draining = runtime.drainJobs();
    await door.entered;
    const stopping = runtime.stop(5_000);
    door.release();
    await stopping;
    await draining;
    expect(
      spy.completions.map((entry) => [entry.attempt.attempt, entry.granted, entry.outcome.kind]),
    ).toEqual([[1, true, 'succeeded']]);
    expect(log.warnings.filter((line) => line.includes('still running'))).toEqual([]);
  });

  test('the door counts only the read-only units of a tenant, so background reads of the namespace and deployment scopes never close it', async () => {
    const { runtime, spy } = await startWatched({ workers: { queues: ['held'] } });
    await enqueueHeld(runtime);
    const door = gate(1);
    spy.hold = door;
    const read = () =>
      runtime.adapter.unit(
        runtime.namespace,
        { level: 'namespace', reason: 'jobs' },
        async () => undefined,
        { readOnly: true },
      );
    const deploymentRead = () =>
      runtime.adapter.unit(runtime.namespace, { level: 'deployment' }, async () => undefined, {
        readOnly: true,
      });
    for (const each of [read(), deploymentRead(), read(), deploymentRead()]) void each;
    const draining = runtime.drainJobs();
    await door.entered;
    expect(spy.takes.flatMap((take) => take.jobs)).toHaveLength(1);
    expect(door.arrivals).toBe(2);
    door.release();
    await draining;
    await runtime.stop();
  });

  test('a handler that never settles holds stop past its deadline only for the give-back; the job is released for another worker', async () => {
    const log = lines();
    const { runtime, spy } = await startWatched({
      workers: { queues: ['held'] },
      logger: log.logger,
    });
    await enqueueHeld(runtime);
    const door = gate(1);
    spy.hold = door;
    void runtime.drainJobs().catch(() => undefined);
    await door.entered;
    expect((await statsOf(runtime, 'held'))?.running).toBe(1);
    await runtime.stop(50);
    expect(spy.completions).toEqual([]);
    expect(log.warnings.filter((line) => line.includes('could not be released'))).toEqual([]);
    // The adapter is closed once `stop` returns; the release itself reached the store before it
    // closed, and gave back the one attempt, the first. The test below shows that the take of
    // another worker finds a released attempt under the same number.
    expect(spy.releases.map((entry) => entry.released.map((attempt) => attempt.attempt))).toEqual([
      [1],
    ]);
    expect(log.warnings).toContain('attempts were still running at the deadline');
  });

  test('at the deadline the attempts left are aborted with a shutdown reason, released, and completed by nobody', async () => {
    const { runtime, spy } = await startWatched();
    const queue = ownQueue(runtime);
    const seen = {
      started: Promise.withResolvers<void>(),
      aborted: Promise.withResolvers<unknown>(),
    };
    const never = (job: Job): Promise<void> => {
      job.signal.addEventListener('abort', () => seen.aborted.resolve(job.signal.reason));
      seen.started.resolve();
      return new Promise<void>(() => undefined);
    };
    const handle = await queue.work('stuck', never, {
      slots: 1,
      capabilitySets: [''],
      revision: 1,
    });
    await enqueueAll(runtime, queue, [jobSpecOf(runtime, { queue: 'stuck' })]);
    queue.probe.wake();
    await seen.started.promise;
    expect(await handle.drain(Temporal.Now.instant())).toBe(1);
    expect(await seen.aborted.promise).toMatchObject({ code: 'core.unavailable' });
    queue.probe.wake();
    expect(spy.completions).toEqual([]);
    const stats = await statsOf(runtime, 'stuck');
    expect([stats?.due, stats?.running]).toEqual([1, 0]);
    const taken = await runtime.adapter.unit(
      runtime.namespace,
      { level: 'namespace', reason: 'jobs' },
      (unit) =>
        unit.jobs.take('stuck', 'other-worker', {
          limit: 1,
          capabilitySets: [''],
          maxRevision: 1,
          leaseMs: 30_000,
        }),
    );
    expect(taken.jobs.map((job) => job.attempt.attempt)).toEqual([1]);
    await runtime.stop();
  });

  test('a fetcher drained twice does not stop the renewals of the others', async () => {
    const { runtime, spy } = await startWatched();
    const queue = ownQueue(runtime);
    const door = Promise.withResolvers<void>();
    const started = Promise.withResolvers<void>();
    const options = { slots: 1, capabilitySets: [''], revision: 1 };
    const idle = await queue.work('quiet', async () => undefined, options);
    await queue.work(
      'busy',
      async () => {
        started.resolve();
        await door.promise;
      },
      options,
    );
    await enqueueAll(runtime, queue, [jobSpecOf(runtime, { queue: 'busy' })]);
    queue.probe.wake();
    await started.promise;
    const renewed: number[] = [];
    spy.heartbeat = (attempts) => {
      renewed.push(attempts.length);
      return undefined;
    };
    await idle.drain(Temporal.Now.instant());
    await idle.drain(Temporal.Now.instant());
    await runtime.advanceTo(runtime.clock.now().add({ seconds: 11 }));
    queue.probe.wake();
    await vi.waitFor(() => expect(renewed).toContain(1));
    door.resolve();
    await queue.probe.idle();
    await runtime.stop();
  });

  test('a runtime without workers starts no fetcher: the job stays available', async () => {
    const { runtime } = await startWatched();
    await lendBook(runtime, 'Dune');
    await askCloseAll(runtime, '00000000-0000-7000-8000-000000000002');
    expect(await runtime.advanceTo(runtime.clock.now().add({ hours: 1 }))).toBe(0);
    const stats = await statsOf(runtime, 'commands');
    expect([stats?.due, stats?.running]).toEqual([1, 0]);
    await expect(runtime.drainJobs()).rejects.toMatchObject({ code: 'core.internal' });
    await runtime.stop();
  });
});
