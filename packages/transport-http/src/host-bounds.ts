import { defaultMaxBodyBytes } from './default-max-body-bytes.ts';
import { defaultMaxStreams } from './default-max-streams.ts';
import type { HttpHostOptions } from './http-host-options.ts';
import type { ListenerBounds } from './listener-bounds.ts';

const longestTimer = 2_147_483_647;

/**
 * The listener bounds of `options` with their defaults filled in (section 16.4.11). Pure; throws a
 * TypeError naming the option and its rule.
 */
export function hostBounds(options: HttpHostOptions): ListenerBounds {
  for (const name of [
    'maxBodyBytes',
    'maxConnections',
    'maxHeaderBytes',
    'maxBodyBytesInFlight',
  ] as const) {
    const value = options[name];
    if (value !== undefined && !(Number.isInteger(value) && value >= 1)) {
      throw new TypeError(`httpHost: ${name} must be a positive integer.`);
    }
  }
  for (const name of [
    'headersTimeoutMs',
    'requestTimeoutMs',
    'keepAliveTimeoutMs',
    'timeoutCheckMs',
  ] as const) {
    const value = options[name];
    if (value !== undefined && !(Number.isInteger(value) && value >= 1 && value <= longestTimer)) {
      throw new TypeError(
        `httpHost: ${name} must be a positive integer of milliseconds, at most ${longestTimer}.`,
      );
    }
  }
  const maxBodyBytes = options.maxBodyBytes ?? defaultMaxBodyBytes;
  const requestTimeoutMs = options.requestTimeoutMs ?? 60_000;
  const bounds: ListenerBounds = {
    maxBodyBytes,
    maxConnections:
      options.maxConnections ?? (options.live?.maxStreams ?? defaultMaxStreams) + 1024,
    headersTimeoutMs: options.headersTimeoutMs ?? Math.min(10_000, requestTimeoutMs),
    requestTimeoutMs,
    keepAliveTimeoutMs: options.keepAliveTimeoutMs ?? 5000,
    timeoutCheckMs: options.timeoutCheckMs ?? 1000,
    maxHeaderBytes: options.maxHeaderBytes ?? 16_384,
    maxBodyBytesInFlight: options.maxBodyBytesInFlight ?? Math.max(67_108_864, 4 * maxBodyBytes),
  };
  if (bounds.headersTimeoutMs > bounds.requestTimeoutMs) {
    throw new TypeError('httpHost: headersTimeoutMs must not be above requestTimeoutMs.');
  }
  if (bounds.maxBodyBytesInFlight < bounds.maxBodyBytes) {
    throw new TypeError('httpHost: maxBodyBytesInFlight must be at least maxBodyBytes.');
  }
  return bounds;
}
