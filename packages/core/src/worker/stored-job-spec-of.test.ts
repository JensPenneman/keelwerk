import { expect, it } from 'vitest';
import type { JobSpec } from '../jobs/job-spec.ts';
import type { QuotaView } from '../quotas/quota-view.ts';
import { storedJobSpecOf } from './stored-job-spec-of.ts';

const now = Temporal.Instant.from('2026-03-04T05:06:07Z');
const tenant = { level: 'tenant', backendId: 'b', tenantId: 't' } as const;

const limits = {
  limitOf: () => {
    throw new Error('not read');
  },
  queueOf: () => ({ running: 7, queued: 100, weight: 3 }),
} as unknown as QuotaView;

function specOf(run: JobSpec['run'], scope: JobSpec['scope'] = tenant): JobSpec {
  return {
    queue: 'q',
    run,
    scope,
    principal: { kind: 'system' } as unknown as JobSpec['principal'],
    causation: {},
    build: { id: 'b', revision: 1 },
  };
}

it('an action job gets kind action, the lane limits of its scope and createdAt now', () => {
  const job = specOf({ action: 'm.go', input: {} });
  expect(storedJobSpecOf(job, limits, now)).toEqual({
    ...job,
    kind: 'action',
    laneCap: 7,
    laneWeight: 3,
    createdAt: now,
  });
});

it('an effect job gets kind effect', () => {
  const stored = storedJobSpecOf(specOf({ executor: 'x', effect: 'e' }), limits, now);
  expect(stored.kind).toBe('effect');
  expect(stored.laneCap).toBe(7);
});

it('without limits, and in the deployment scope, the cap is 4 and no weight', () => {
  const run = { action: 'm.go', input: {} };
  const without = storedJobSpecOf(specOf(run), undefined, now);
  expect(without.laneCap).toBe(4);
  expect(without).not.toHaveProperty('laneWeight');
  const deployment = storedJobSpecOf(specOf(run, { level: 'deployment' }), limits, now);
  expect(deployment.laneCap).toBe(4);
  expect(deployment).not.toHaveProperty('laneWeight');
});
