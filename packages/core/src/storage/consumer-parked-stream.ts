import type { ParkedStream } from './parked-stream.ts';

/** A row of `kw_parked` with the consumer it is parked for. */
export interface ConsumerParkedStream extends ParkedStream {
  readonly consumer: string;
}
