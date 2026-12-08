import { receiptGateTransport } from '../invoker/receipt-gate-transport.ts';
import type { Unit } from '../storage/unit.ts';
import type { RedecideInput } from './redecide-input.ts';

/**
 * The transport a re-decide runs the command's loads and checks under: the one the gate judged
 * the original call under. That is the transport of the accepting call, which the command's
 * receipt keeps (a job reads it through the same helper, `receiptGateTransport`); never the
 * `transport` the decision record holds, which a job reads as its own `'job'`. `input.transport`
 * overrides the receipt (for a receipt that has expired); a receipt that is gone, or that belongs
 * to another action, gives `null`: unknown, where every deny that lists transports applies.
 * A receipt that keeps `'job'` (a worker's run wrote it) or `'runtime'` (a tenant hook or a control
 * command wrote it) gives `null` too, through `receiptGateTransport` (no mapping of its own here):
 * no carrier gates under either, so the gate used `null`.
 * The receipt and the gate still disagree in three cases, where a re-decide can run looser than
 * the original or report a difference that is not real: a control create that carries
 * `who.request` (it ran under `null`, its receipt keeps that request's transport); a command
 * nested in a job (decided under the job's transport, its receipt keeps `'job'`); and a job made
 * by an enqueue effect that reused the command id of an accepted call, which takes over that
 * receipt and runs under `null`. `RedecideInput.transport` re-decides each of them as it ran
 * (`transport: null` for the first and the last).
 */
export async function recordedTransportOf(
  unit: Unit,
  input: Pick<RedecideInput, 'transport' | 'commandId'>,
  action: string,
): Promise<string | null> {
  if (input.transport !== undefined) return input.transport;
  const receipt = await unit.receipts.get(input.commandId);
  if (receipt === undefined || receipt.action !== action) return null;
  return receiptGateTransport(receipt.request.transport);
}
