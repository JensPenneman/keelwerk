/** What `hostBounds` answers: every bound of the listeners with its default filled in (16.4.11). */
export interface ListenerBounds {
  readonly maxBodyBytes: number;
  readonly maxConnections: number;
  readonly headersTimeoutMs: number;
  readonly requestTimeoutMs: number;
  readonly keepAliveTimeoutMs: number;
  readonly timeoutCheckMs: number;
  readonly maxHeaderBytes: number;
  readonly maxBodyBytesInFlight: number;
}
