import { describe, expect, it } from 'vitest';
import { hostBounds } from '../src/host-bounds.ts';
import { httpHost } from '../src/index.ts';

const timeOptions = [
  'headersTimeoutMs',
  'requestTimeoutMs',
  'keepAliveTimeoutMs',
  'timeoutCheckMs',
] as const;
const options = [
  'maxConnections',
  ...timeOptions,
  'maxHeaderBytes',
  'maxBodyBytesInFlight',
] as const;

describe('hostBounds', () => {
  it('fills every default: 1 MiB body, 11,024 connections, 10 s headers, 60 s request, 5 s keep-alive, 1 s check, 16 KiB headers, 64 MiB in flight', () => {
    expect(hostBounds({})).toEqual({
      maxBodyBytes: 1_048_576,
      maxConnections: 11_024,
      headersTimeoutMs: 10_000,
      requestTimeoutMs: 60_000,
      keepAliveTimeoutMs: 5000,
      timeoutCheckMs: 1000,
      maxHeaderBytes: 16_384,
      maxBodyBytesInFlight: 67_108_864,
    });
  });

  it('derives maxConnections from live.maxStreams and the budget from maxBodyBytes', () => {
    expect(hostBounds({ live: { maxStreams: 50 } }).maxConnections).toBe(1074);
    expect(hostBounds({ maxBodyBytes: 20_971_520 }).maxBodyBytesInFlight).toBe(83_886_080);
  });

  it('defaults headersTimeoutMs to requestTimeoutMs when that is lower than 10,000', () => {
    expect(() => httpHost({ requestTimeoutMs: 5_000 })).not.toThrow();
    expect(hostBounds({ requestTimeoutMs: 5_000 })).toMatchObject({
      headersTimeoutMs: 5_000,
      requestTimeoutMs: 5_000,
    });
  });

  it('keeps every given value', () => {
    const given = {
      maxBodyBytes: 100,
      maxConnections: 7,
      headersTimeoutMs: 2,
      requestTimeoutMs: 3,
      keepAliveTimeoutMs: 4,
      timeoutCheckMs: 5,
      maxHeaderBytes: 6,
      maxBodyBytesInFlight: 100,
    };
    expect(hostBounds(given)).toEqual(given);
  });

  it.each(
    options.flatMap((name) =>
      [0, -1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '5'].map(
        (value) => [name, value] as const,
      ),
    ),
  )('refuses %s = %s', (name, value) => {
    const refuse = () => httpHost({ [name]: value });
    expect(refuse).toThrow(TypeError);
    expect(refuse).toThrow(name);
    expect(refuse).toThrow(/must be a positive integer/);
  });

  it.each(timeOptions)('refuses a time limit above 2147483647 in %s', (name) => {
    expect(() => httpHost({ [name]: 2_147_483_648 })).toThrow(/at most 2147483647/);
  });

  it('accepts every time limit at 2147483647', () => {
    expect(
      hostBounds({
        headersTimeoutMs: 2_147_483_647,
        requestTimeoutMs: 2_147_483_647,
        keepAliveTimeoutMs: 2_147_483_647,
        timeoutCheckMs: 2_147_483_647,
      }),
    ).toMatchObject({ requestTimeoutMs: 2_147_483_647 });
  });

  it('refuses headersTimeoutMs above requestTimeoutMs, given or by default', () => {
    expect(() => httpHost({ headersTimeoutMs: 2, requestTimeoutMs: 1 })).toThrow(
      'httpHost: headersTimeoutMs must not be above requestTimeoutMs.',
    );
    expect(() => httpHost({ headersTimeoutMs: 60_001 })).toThrow(
      /headersTimeoutMs must not be above/,
    );
  });

  it('refuses maxBodyBytesInFlight below maxBodyBytes', () => {
    expect(() => httpHost({ maxBodyBytes: 2048, maxBodyBytesInFlight: 2047 })).toThrow(
      'httpHost: maxBodyBytesInFlight must be at least maxBodyBytes.',
    );
  });

  it('keeps the 0.3.0 message for maxBodyBytes', () => {
    expect(() => httpHost({ maxBodyBytes: 0 })).toThrow(
      new TypeError('httpHost: maxBodyBytes must be a positive integer.'),
    );
  });
});
