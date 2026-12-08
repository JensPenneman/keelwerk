import type { Carrier } from './carrier.ts';

/**
 * The transport the gate judges a call under (section 8.4): a worker's job is judged under the
 * transport its carrier keeps (its receipt's, or null when it has none: S-122), never under the
 * job's own `'job'`; any other call under the transport it came in on. The one way to compute it.
 */
export function gateTransportOf(carrier: Pick<Carrier, 'transport' | 'job'>): string | null {
  return carrier.job === undefined ? carrier.transport : carrier.job.transport;
}
