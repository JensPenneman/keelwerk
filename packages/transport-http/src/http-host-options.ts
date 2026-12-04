import type { LiveSocketHostOptions } from './live-socket-host-options.ts';
import type { SseHostOptions } from './sse-host-options.ts';

/** What `httpHost({ ... })` takes in the deployment's infrastructure list (section 16.3.3). */
export interface HttpHostOptions {
  /** The TCP listener; absent means the host serves `fetch` and the operator socket only. */
  readonly listen?: {
    /** 0 picks a free port. */
    readonly port: number;
    /** Default: the loopback address, so exposing the host is always a deliberate choice. */
    readonly hostname?: string;
  };
  /** CIDR ranges whose forwarding headers name the client address; empty by default (S-38). */
  readonly trustedProxies?: readonly string[];
  /** Request body limit in bytes; default 1 MiB (section 16.4.11). */
  readonly maxBodyBytes?: number;
  /** The bounds of server-sent event streams: the ping, the longest life, the queue of a connection and the open streams (15.4.5, 15.4.10). */
  readonly live?: SseHostOptions;
  /** The bounds of `keelwerk.live.v1` WebSocket sockets (15.4.7, 15.4.10). */
  readonly liveSocket?: LiveSocketHostOptions;
  /** Connections each listener holds at once (TCP and operator socket, each its own); default live.maxStreams + 1,024 (11,024). Past it Node closes a new connection unanswered; streams and live sockets count. */
  readonly maxConnections?: number;
  /** Milliseconds a client may take to send its headers; default 10,000, or requestTimeoutMs when that is lower. Past it: 408, then the connection closes. */
  readonly headersTimeoutMs?: number;
  /** Milliseconds a client may take to send its whole request, body included; default 60,000; never a response or stream. Past it: 408 and close. At least headersTimeoutMs. */
  readonly requestTimeoutMs?: number;
  /** Milliseconds an idle keep-alive connection stays open; default 5,000 (sent as `Keep-Alive: timeout=5`). */
  readonly keepAliveTimeoutMs?: number;
  /** How often the two time limits are checked, in milliseconds; default 1,000, so a limit acts within about a second. */
  readonly timeoutCheckMs?: number;
  /** Bytes of the request line and headers; default 16,384. Above it: 431, then close. */
  readonly maxHeaderBytes?: number;
  /** Bytes of request bodies the TCP listener reads at once; default the larger of 64 MiB and 4 x maxBodyBytes. A body that does not fit: 503 `core.unavailable`, Retry-After 1. Bytes count as they arrive, so a connection that has sent no body holds none, and an admitted body can be cut with 503 mid-upload when other bodies fill the budget. At least maxBodyBytes. */
  readonly maxBodyBytesInFlight?: number;
}
