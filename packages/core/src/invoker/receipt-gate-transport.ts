/**
 * The transport the gate judged a call under, read from the transport its receipt records: `'job'`
 * (a worker's run wrote the receipt) and `'runtime'` (a tenant hook or a control command wrote it)
 * are the kernel's own names, no carrier gates under either, so the gate used `null`: unknown,
 * where every deny that lists transports applies. Any other value is the transport the call came
 * in on. The one mapping for a job that takes a receipt over and for a re-decide.
 */
export function receiptGateTransport(transport: string): string | null {
  return transport === 'job' || transport === 'runtime' ? null : transport;
}
