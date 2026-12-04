import { mkdtemp } from 'node:fs/promises';
import { Agent, request } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { fakeSession } from './support/fake-session.ts';
import { quietHub } from './support/quiet-hub.ts';
import { type RawConnection, rawConnection } from './support/raw-connection.ts';
import { socketHost } from './support/socket-host.ts';
import { useHosts } from './support/use-hosts.ts';

const { setup, directories } = useHosts();

const connections: RawConnection[] = [];
afterEach(() => {
  for (const connection of connections.splice(0)) connection.socket.destroy();
});

function raw(target: number | string, text?: string): RawConnection {
  const made = rawConnection(target, text);
  connections.push(made);
  return made;
}

const health = 'GET /_keelwerk/health HTTP/1.1\r\nHost: x.example\r\n\r\n';
const answeredText = /^HTTP\/1\.1 200[\s\S]*\{"status":"ok"\}/;
const answered = (received: string) => answeredText.test(received);

describe('the connection limit', () => {
  it('closes connection N+1 unanswered and counts the drop; after one of N closes, a new one is served', async () => {
    const { host, telemetry } = setup({
      listen: { port: 0 },
      maxConnections: 2,
      keepAliveTimeoutMs: 600_000,
    });
    const { port } = await host.listen();
    if (port === undefined) throw new Error('the host has no port');
    const first = raw(port, health);
    const second = raw(port, health);
    expect(await first.until(answered)).toMatch(answeredText);
    expect(await second.until(answered)).toMatch(answeredText);
    const third = raw(port, health);
    await third.closed;
    await telemetry.recorded('keelwerk.transport.dropped_connections');
    expect(third.received()).toBe('');
    expect(
      telemetry.measurements.filter((m) => m.name === 'keelwerk.transport.dropped_connections'),
    ).toEqual([
      { name: 'keelwerk.transport.dropped_connections', value: 1, attributes: { listener: 'tcp' } },
    ]);
    first.socket.destroy();
    await telemetry.recorded('keelwerk.transport.active_connections', (value) => value === -1);
    const fourth = raw(port, health);
    expect(await fourth.until(answered)).toMatch(answeredText);
  });

  it('an open live socket holds a connection', async () => {
    const made = await socketHost(quietHub({ open: 0 }), {
      session: fakeSession(),
      host: { maxConnections: 1 },
    });
    try {
      const client = await made.connect();
      if (!('socket' in client)) throw new Error(`refused with ${client.status}`);
      const refused = raw(made.port, health);
      await refused.closed;
      await made.telemetry.recorded('keelwerk.transport.dropped_connections');
      expect(refused.received()).toBe('');
      await client.close();
    } finally {
      await made.host.stop(100);
    }
  });

  it('the operator socket has its own limit', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'kw-op-'));
    directories.push(directory);
    const { host, telemetry } = setup(
      { maxConnections: 1, keepAliveTimeoutMs: 600_000 },
      undefined,
      {
        operator: { socket: join(directory, 'run', 'operator.sock') },
      },
    );
    const { operatorSocket } = await host.listen();
    if (operatorSocket === undefined) throw new Error('the host has no operator socket');
    const first = raw(operatorSocket, health);
    expect(await first.until(answered)).toMatch(answeredText);
    const second = raw(operatorSocket, health);
    await second.closed;
    await telemetry.recorded('keelwerk.transport.dropped_connections');
    expect(second.received()).toBe('');
    expect(
      telemetry.measurements.filter((m) => m.name === 'keelwerk.transport.dropped_connections'),
    ).toEqual([
      {
        name: 'keelwerk.transport.dropped_connections',
        value: 1,
        attributes: { listener: 'operator' },
      },
    ]);
  });
});

describe('the header cap', () => {
  it('answers 431 to a header block above maxHeaderBytes and runs nothing', async () => {
    const { host, invoker } = setup({ listen: { port: 0 }, maxHeaderBytes: 4096 });
    const { port } = await host.listen();
    if (port === undefined) throw new Error('the host has no port');
    const connection = raw(
      port,
      `GET /_keelwerk/health HTTP/1.1\r\nHost: x.example\r\nX-Big: ${'a'.repeat(5 * 1024)}\r\n\r\n`,
    );
    await connection.closed;
    expect(connection.received().startsWith('HTTP/1.1 431')).toBe(true);
    expect(invoker.opened).toHaveLength(0);
  });
});

describe('keep-alive', () => {
  it.each([
    [undefined, 'timeout=5'],
    [7000, 'timeout=7'],
  ])('sends the keep-alive limit it keeps: keepAliveTimeoutMs %s gives %s', async (given, sent) => {
    const { host } = setup({
      listen: { port: 0 },
      ...(given === undefined ? {} : { keepAliveTimeoutMs: given }),
    });
    const { port } = await host.listen();
    const agent = new Agent({ keepAlive: true });
    try {
      const header = await new Promise<string | string[] | undefined>((resolve, reject) => {
        request({ port, host: '127.0.0.1', path: '/_keelwerk/health', agent }, (incoming) => {
          incoming.resume();
          incoming.on('end', () => resolve(incoming.headers['keep-alive']));
        })
          .on('error', reject)
          .end();
      });
      expect(header).toBe(sent);
    } finally {
      agent.destroy();
    }
  });
});
