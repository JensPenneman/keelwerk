import { describe, expect, test } from 'vitest';
import { rawConnection } from './support/raw-connection.ts';
import { useHosts } from './support/use-hosts.ts';

const { setup } = useHosts();
const allow = 'GET, POST, PUT, PATCH, DELETE, OPTIONS, QUERY';

/**
 * A host with one stream slot per client and one mounted route that counts its calls: it answers
 * an event stream, and with `refuseHead` its own 400 to a HEAD.
 */
function countedHost(refuseHead = false) {
  const made = setup({ listen: { port: 0 }, live: { maxStreamsPerPrincipal: 1 } });
  let calls = 0;
  made.host.route({ app: 'library', transport: 'sse-test', prefix: '/events' }, async (request) => {
    calls += 1;
    if (refuseHead && request.method === 'HEAD') {
      return Response.json({ refused: true }, { status: 400 });
    }
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => controller.enqueue(new TextEncoder().encode('data: first\n\n')),
    });
    return new Response(body, { headers: { 'content-type': 'text/event-stream' } });
  });
  const send = (method: 'GET' | 'HEAD') =>
    made.host.fetch(
      new Request('https://library.example/events/x', {
        method,
        headers: { accept: 'text/event-stream' },
      }),
      { remoteAddress: '198.18.0.9' },
    );
  return { ...made, send, calls: () => calls };
}

describe('a HEAD request to a route that counts it as a stream', () => {
  test('in process: the host answers 405 with its Allow list, runs no route and keeps no slot', async () => {
    const { send, calls } = countedHost();
    const head = await send('HEAD');
    expect(head.status).toBe(405);
    expect(head.headers.get('allow')).toBe(allow);
    expect(calls()).toBe(0);
    // The one slot of the client is free: a GET opens, and a second GET finds the slot taken.
    const first = await send('GET');
    try {
      expect(first.status).toBe(200);
      const second = await send('GET');
      expect(second.status).toBe(429);
      await second.body?.cancel();
      expect(calls()).toBe(1);
    } finally {
      await first.body?.cancel();
    }
  });

  test('in process: a route that would refuse the HEAD itself is not asked, and the slot stays free', async () => {
    const { send, calls } = countedHost(true);
    const head = await send('HEAD');
    expect(head.status).toBe(405);
    expect(head.headers.get('allow')).toBe(allow);
    expect(calls()).toBe(0);
    const next = await send('GET');
    try {
      expect(next.status).toBe(200);
    } finally {
      await next.body?.cancel();
    }
  });

  test('over a socket: the host answers 405, and a GET of the same client then opens', async () => {
    const { host, calls } = countedHost();
    const { port } = await host.listen();
    if (port === undefined) throw new Error('the host listens on a TCP port');
    const text = (method: 'GET' | 'HEAD') =>
      `${method} /events/x HTTP/1.1\r\nHost: library.example\r\nAccept: text/event-stream\r\nConnection: close\r\n\r\n`;
    const head = rawConnection(port, text('HEAD'));
    await head.closed;
    expect(head.received()).toMatch(/^HTTP\/1\.1 405 /);
    expect(head.received()).toMatch(/^allow: GET, POST, PUT, PATCH, DELETE, OPTIONS, QUERY\r$/im);
    expect(calls()).toBe(0);
    const get = rawConnection(port, text('GET'));
    try {
      const answer = await get.until((received) => received.includes('\r\n\r\n'));
      expect(answer).toMatch(/^HTTP\/1\.1 200 /);
      expect(calls()).toBe(1);
    } finally {
      get.socket.destroy();
      await get.closed;
    }
  });

  test('in process: a HEAD the route counts without an event-stream Accept is answered 405 too', async () => {
    const { host } = setup({ live: { maxStreamsPerPrincipal: 1 } });
    let calls = 0;
    host.route(
      { app: 'library', transport: 'sse-test', prefix: '/events', streams: () => true },
      async () => {
        calls += 1;
        return new Response(new ReadableStream<Uint8Array>(), {
          headers: { 'content-type': 'text/event-stream' },
        });
      },
    );
    const send = (method: 'GET' | 'HEAD') =>
      host.fetch(new Request('https://library.example/events/x', { method }), {
        remoteAddress: '198.18.0.10',
      });
    const head = await send('HEAD');
    expect([head.status, head.headers.get('allow'), calls]).toEqual([405, allow, 0]);
    const next = await send('GET');
    try {
      expect(next.status).toBe(200);
    } finally {
      await next.body?.cancel();
    }
  });
});
