import type { Unit } from '../storage/unit.ts';
import type { RedecideInput } from './redecide-input.ts';

/**
 * The transport a re-decide runs the command's loads and checks under: the one the gate judged
 * the original call under. That is the transport of the accepting call, which the command's
 * receipt keeps (a job reads the same value, `worker/prepare-action-job.ts`); never the
 * `transport` the decision record holds, which a job reads as its own `'job'`. `input.transport`
 * overrides the receipt (for a receipt that has expired); a receipt that is gone, or that belongs
 * to another action, gives `null`: unknown, where every deny that lists transports applies.
 * A receipt written by a worker's run keeps `'job'`, which means the gate used `null`: the job
 * had no accepted receipt of its own (`worker/prepare-action-job.ts`), so that value gives `null`.
 */
export async function recordedTransportOf(
  unit: Unit,
  input: Pick<RedecideInput, 'transport' | 'commandId'>,
  action: string,
): Promise<string | null> {
  if (input.transport !== undefined) return input.transport;
  const receipt = await unit.receipts.get(input.commandId);
  if (receipt === undefined || receipt.action !== action) return null;
  return receipt.request.transport === 'job' ? null : receipt.request.transport;
}
