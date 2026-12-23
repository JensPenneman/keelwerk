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
    expect([head.body, await head.text()]).toEqual([null, '']);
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
    expect(head.received().endsWith('\r\n\r\n')).toBe(true);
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

/**
 * A host with two mounted routes that count no request as a stream (no `streams`, and the requests
 * ask for no event stream): `/files` answers a short body, `/feed` a body that stays open and counts
 * the cancels it gets. Both count their calls and answer a status and type other than the defaults.
 */
function uncountedHost() {
  const made = setup({ listen: { port: 0 } });
  let fileCalls = 0;
  let feedCalls = 0;
  let cancels = 0;
  made.host.route({ app: 'library', transport: 'files-test', prefix: '/files' }, async () => {
    fileCalls += 1;
    return new Response('abc', {
      status: 203,
      headers: { 'content-type': 'application/octet-stream', 'x-route': 'files' },
    });
  });
  made.host.route({ app: 'library', transport: 'feed-test', prefix: '/feed' }, async () => {
    feedCalls += 1;
    const body = new ReadableStream<Uint8Array>({
      start: (controller) => controller.enqueue(new TextEncoder().encode('first')),
      cancel: () => {
        cancels += 1;
      },
    });
    return new Response(body, {
      status: 202,
      headers: { 'content-type': 'application/octet-stream', 'x-route': 'feed' },
    });
  });
  const send = (method: 'GET' | 'HEAD', path: string) =>
    made.host.fetch(new Request(`https://library.example${path}`, { method }), {
      remoteAddress: '198.18.0.11',
    });
  const head = async (path: string) => {
    const { port } = await made.host.listen();
    if (port === undefined) throw new Error('the host listens on a TCP port');
    const connection = rawConnection(
      port,
      `HEAD ${path} HTTP/1.1\r\nHost: library.example\r\nConnection: close\r\n\r\n`,
    );
    await connection.closed;
    return connection.received();
  };
  return {
    send,
    head,
    fileCalls: () => fileCalls,
    feedCalls: () => feedCalls,
    cancels: () => cancels,
  };
}

describe('a HEAD request to a route that does not count it as a stream', () => {
  test('in process: the route runs once, and the answer is its GET answer without the body', async () => {
    const h = uncountedHost();
    const head = await h.send('HEAD', '/files/a');
    const answer = (response: Response) => [
      response.status,
      response.headers.get('content-type'),
      response.headers.get('x-route'),
    ];
    expect([...answer(head), head.body, h.fileCalls()]).toEqual([
      203,
      'application/octet-stream',
      'files',
      null,
      1,
    ]);
    const get = await h.send('GET', '/files/a');
    expect([...answer(get), await get.text(), h.fileCalls()]).toEqual([...answer(head), 'abc', 2]);
  });

  test('over a socket: the route runs once, and the answer has its head and no body', async () => {
    const h = uncountedHost();
    const received = await h.head('/files/a');
    expect(received).toMatch(/^HTTP\/1\.1 203 /);
    expect(received).toMatch(/^x-route: files\r$/im);
    expect(received).toMatch(/^content-type: application\/octet-stream\r$/im);
    expect(received.endsWith('\r\n\r\n')).toBe(true);
    expect(received).not.toContain('abc');
    expect(h.fileCalls()).toBe(1);
  });

  test('in process: the body that stays open is cancelled once the answer is made', async () => {
    const h = uncountedHost();
    const head = await h.send('HEAD', '/feed/a');
    expect([
      head.status,
      head.headers.get('x-route'),
      head.body,
      h.feedCalls(),
      h.cancels(),
    ]).toEqual([202, 'feed', null, 1, 1]);
  });

  test('over a socket: the body that stays open is cancelled before the connection closes', async () => {
    const h = uncountedHost();
    const received = await h.head('/feed/a');
    expect(received).toMatch(/^HTTP\/1\.1 202 /);
    expect(received).toMatch(/^x-route: feed\r$/im);
    expect(received.endsWith('\r\n\r\n')).toBe(true);
    expect([h.feedCalls(), h.cancels()]).toEqual([1, 1]);
  });
});
