import type { StateToken } from '@keelwerk/core';
import { afterEach, describe, expect, it } from 'vitest';
import { fakeSession } from './support/fake-session.ts';
import { quietHub } from './support/quiet-hub.ts';
import { type RawConnection, rawConnection } from './support/raw-connection.ts';
import { socketHost } from './support/socket-host.ts';
import { streamHost } from './support/stream-host.ts';
import { useHosts } from './support/use-hosts.ts';

const { setup } = useHosts();

/** Limits at most a fiftieth of the case's time limit, checked often. */
const limits = { headersTimeoutMs: 100, requestTimeoutMs: 100, timeoutCheckMs: 10 } as const;

const connections: RawConnection[] = [];
afterEach(() => {
  for (const connection of connections.splice(0)) connection.socket.destroy();
});

function raw(target: number | string, text?: string): RawConnection {
  const made = rawConnection(target, text);
  connections.push(made);
  return made;
}

const token = 'v2.0.1.00000000.00000000000000000000000000000000' as StateToken;
const slowHeaders = 'GET /_keelwerk/health HTTP/1.1\r\nHost: x.example\r\nX-Partial: ';

describe('the time limits of a request', () => {
  it('cuts a client that never finishes its headers, and runs nothing', async () => {
    const { host, invoker } = setup({ listen: { port: 0 }, ...limits });
    const { port } = await host.listen();
    if (port === undefined) throw new Error('the host has no port');
    const connection = raw(port, slowHeaders);
    await connection.closed;
    const received = connection.received();
    expect(received === '' || received.startsWith('HTTP/1.1 408')).toBe(true);
    expect(invoker.opened).toHaveLength(0);
  });

  it('cuts a client that stops sending its body; the body budget is whole and the host is at rest afterwards', async () => {
    const { host, invoker, telemetry } = setup({
      listen: { port: 0 },
      ...limits,
      maxBodyBytes: 1024,
      maxBodyBytesInFlight: 1024,
    });
    let calls = 0;
    host.route({ app: 'library', transport: 'rest', prefix: '/api' }, async () => {
      calls += 1;
      return new Response('done');
    });
    const { port } = await host.listen();
    if (port === undefined) throw new Error('the host has no port');
    const connection = raw(
      port,
      `POST /api HTTP/1.1\r\nHost: library.example\r\nContent-Length: 1000\r\n\r\n${'a'.repeat(10)}`,
    );
    await connection.closed;
    // The bytes that arrived, if any, were taken and given back; the request has ended once the
    // active-requests count is back down, which is after the give-back.
    await telemetry.recorded('http.server.active_requests', (value) => value === -1);
    expect(
      telemetry.measurements
        .filter((m) => m.name === 'keelwerk.transport.body_bytes_in_flight')
        .reduce((sum, m) => sum + m.value, 0),
    ).toBe(0);
    expect(calls).toBe(0);
    expect(invoker.opened).toHaveLength(0);
    const full = await fetch(`http://127.0.0.1:${port}/_keelwerk/v1/invoke`, {
      method: 'POST',
      body: JSON.stringify({ action: 'library.echo', input: 'x'.repeat(1024 - 36) }),
    });
    expect(full.status).toBe(200);
    // The deadline is ten times the case limit: resolving proves it was not reached.
    await host.stop(600_000);
  });

  it('a live socket outlives both time limits', async () => {
    const made = await socketHost(quietHub({ open: 0 }), {
      session: fakeSession(),
      host: limits,
    });
    try {
      const client = await made.connect();
      if (!('socket' in client)) throw new Error(`refused with ${client.status}`);
      const slow = raw(made.port, slowHeaders);
      await slow.closed;
      const outcome = new Promise<string>((resolve) => {
        client.socket.once('pong', () => resolve('pong'));
        client.socket.once('close', () => resolve('close'));
      });
      client.socket.ping();
      expect(await outcome).toBe('pong');
      expect(client.socket.readyState).toBe(client.socket.OPEN);
      await client.close();
    } finally {
      await made.host.stop(100);
    }
  });

  it('a server-sent event stream outlives both time limits', async () => {
    const release = Promise.withResolvers<void>();
    const made = streamHost(
      () =>
        (async function* () {
          await release.promise;
          yield { event: 'later', state: token };
        })(),
      { host: { listen: { port: 0 }, ...limits } },
    );
    try {
      const { port } = await made.host.listen();
      if (port === undefined) throw new Error('the host has no port');
      const stream = raw(
        port,
        'GET /_keelwerk/v1/subscribe?action=loans.loanEvents HTTP/1.1\r\nHost: x.example\r\n\r\n',
      );
      expect(await stream.until((received) => received.includes('event: welcome'))).toContain(
        'event: welcome',
      );
      const slow = raw(port, slowHeaders);
      await slow.closed;
      release.resolve();
      expect(await stream.until((received) => received.includes('data: "later"'))).toContain(
        'data: "later"',
      );
    } finally {
      await made.host.stop(100);
    }
  });
});
