import type { ControlStore } from '../control/control-store.ts';
import type { WireError } from '../errors/wire-error.ts';
import type { ActorRef } from '../principals/actor-ref.ts';
import { reactionLineageOf } from '../reactions/reaction-lineage-of.ts';
import type { StoredJob } from '../storage/stored-job.ts';
import type { Unit } from '../storage/unit.ts';
import { appendReceiptChange } from '../write-path/append-receipt-change.ts';
import { receiptExpiryAfter } from '../write-path/receipt-expiry-after.ts';
import type { QueueSource } from './queue-source.ts';
import { receiptOfJob } from './receipt-of-job.ts';

/**
 * Fails the job's own `accepted` receipt with `failure.error` and appends its change record in
 * `unit`. Leaves a receipt that is missing, finished or not the job's own (`receiptOfJob`) as it is.
 */
export async function failJobReceipt(
  unit: Unit,
  context: {
    readonly registry: QueueSource['registry'];
    readonly writer: ControlStore['writer'];
    readonly now: Temporal.Instant;
  },
  job: Pick<StoredJob, 'scope' | 'principal' | 'causation'> & {
    readonly action: string;
    readonly commandId: string;
  },
  failure: { readonly error: WireError; readonly actor: ActorRef },
): Promise<void> {
  const { action, commandId } = job;
  const receipt = await receiptOfJob(unit, job, action, commandId);
  if (receipt?.status !== 'accepted') return;
  const lineage = reactionLineageOf(job.causation.lineage);
  const outcome = { ok: false, error: failure.error } as const;
  await unit.receipts.complete(
    commandId,
    outcome,
    receiptExpiryAfter(context.registry.actions.get(action), context.now),
  );
  await appendReceiptChange(unit, {
    registry: context.registry,
    scope: job.scope,
    receipt: { ...receipt, status: 'failed', outcome },
    meta: {
      actor: failure.actor,
      commandId,
      action,
      causationId: null,
      correlationId: commandId,
      client: null,
      merge: null,
      traceparent: null,
      writer: { build: context.writer.build.id, revision: context.writer.build.revision },
      flags: [],
      decision: null,
      ...(lineage === undefined ? {} : { lineage }),
    },
    hybridClock: context.writer.hybridClock,
    now: context.now,
  });
}
