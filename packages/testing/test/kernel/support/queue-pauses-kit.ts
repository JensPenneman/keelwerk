import type { Job, QueuePause } from '@keelwerk/core';
import type { conformanceApp } from '../../../src/fixtures/index.ts';
import type { TestRuntime } from '../../../src/harness/test-runtime.ts';
import { call, local, ok } from './core-actions-kit.ts';
import { jobSpecOf } from './worker-kit.ts';

export type PausesRuntime = TestRuntime<typeof conformanceApp, 'acme'>;
export const slots = { slots: 2, capabilitySets: [''], revision: 1 };
export const firstCommandId = '00000000-0000-7000-8000-000000000001';
export const secondCommandId = '00000000-0000-7000-8000-000000000002';

/** The rows of kw_queue_pauses for a queue, read in the control namespace. */
export function pausesOf(target: PausesRuntime, queue: string): Promise<readonly QueuePause[]> {
  return target.control.adapter.unit(
    target.control.namespace,
    { level: 'deployment' },
    async (unit) => unit.pauses?.list(queue) ?? [],
    { readOnly: true },
  );
}

export const pauseOn = (target: PausesRuntime, queue: string, over: Record<string, unknown> = {}) =>
  ok(call(target.invoker, local, 'core.pauseQueue', { queue, reason: 'maintenance', ...over }));
export const resumeOn = (
  target: PausesRuntime,
  queue: string,
  over: Record<string, unknown> = {},
) => ok(call(target.invoker, local, 'core.resumeQueue', { queue, ...over }));

/** A handler that records the jobs it ran. */
export function recording() {
  const ran: { readonly input: unknown; readonly attempt: number; readonly runAt: string }[] = [];
  const handler = async (job: Job): Promise<void> => {
    ran.push({
      input: 'input' in job.stored.run ? job.stored.run.input : null,
      attempt: job.stored.attempt.attempt,
      runAt: job.stored.runAt.toString(),
    });
  };
  return { ran, handler };
}

export const numbered = (
  runtime: PausesRuntime,
  queue: string,
  n: number,
  over: Record<string, unknown> = {},
) => jobSpecOf(runtime, { queue, run: { action: 'loans.closeAll', input: n }, ...over });
