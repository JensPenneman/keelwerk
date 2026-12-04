import { mkdtemp } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { postJson } from './support/post-json.ts';
import { type RawConnection, rawConnection } from './support/raw-connection.ts';
import { requestSocket } from './support/request-socket.ts';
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

/** An invoke body of exactly `size` bytes. */
function invokeBody(size: number): string {
  const empty = JSON.stringify({ action: 'library.echo', input: '' }).length;
  return JSON.stringify({ action: 'library.echo', input: 'x'.repeat(size - empty) });
}

const post = (extra: string) =>
  `POST /_keelwerk/v1/invoke HTTP/1.1\r\nHost: library.example\r\nContent-Type: application/json\r\n${extra}\r\n`;
const withLength = (body: string) => post(`Content-Length: ${body.length}\r\n`);
const servedText = /^HTTP\/1\.1 200[\s\S]*"ok":true/;
const served = (received: string) => servedText.test(received);
const budget = 'keelwerk.transport.body_bytes_in_flight';

async function listening() {
  const made = setup({ listen: { port: 0 }, maxBodyBytes: 2048, maxBodyBytesInFlight: 2048 });
  const { port } = await made.host.listen();
  if (port === undefined) throw new Error('the host has no port');
  return { ...made, port };
}

type Made = Awaited<ReturnType<typeof listening>>;

/** The bytes of the budget held now: every take and give the host has recorded, added. */
const held = (made: Made) =>
  made.telemetry.measurements
    .filter((measurement) => measurement.name === budget)
    .reduce((sum, measurement) => sum + measurement.value, 0);

/** A first request that holds 1,100 of the 1,200 bytes it declares (more than half of the 2,048) and waits for the rest. */
async function holding(made: Made) {
  const body = invokeBody(1200);
  const first = raw(made.port, withLength(body) + body.slice(0, 1100));
  await made.telemetry.recorded(budget, () => held(made) === 1100);
  return { first, rest: body.slice(1100) };
}

function refused(connection: RawConnection) {
  const received = connection.received();
  expect(received.startsWith('HTTP/1.1 503')).toBe(true);
  expect(received.toLowerCase()).toContain('retry-after: 1');
  expect(received).toContain('core.unavailable');
}

describe('the body budget', () => {
  it('refuses a body whose declared length does not fit with 503 core.unavailable and Retry-After, without reading it; serves it once the first ends', async () => {
    const made = await listening();
    const { first, rest } = await holding(made);
    const second = invokeBody(1100);
    const early = raw(made.port, withLength(second));
    await early.closed;
    refused(early);
    expect(made.invoker.opened).toHaveLength(0);
    first.write(rest);
    expect(await first.until(served)).toMatch(servedText);
    const again = raw(made.port, withLength(second) + second);
    expect(await again.until(served)).toMatch(servedText);
  });

  it('cuts a chunked body when it outgrows what is left', async () => {
    const made = await listening();
    await holding(made);
    const chunk = 'x'.repeat(1000);
    const chunked = raw(made.port, `${post('Transfer-Encoding: chunked\r\n')}3e8\r\n${chunk}\r\n`);
    await chunked.closed;
    refused(chunked);
    expect(made.invoker.opened).toHaveLength(0);
  });

  it('gives the share back when the client aborts', async () => {
    const made = await listening();
    const { first } = await holding(made);
    first.socket.destroy();
    await made.telemetry.recorded(budget, (value) => value === -1100);
    const body = invokeBody(2048);
    const full = raw(made.port, withLength(body) + body);
    expect(await full.until(served)).toMatch(servedText);
  });

  it('takes nothing for a declared length: a request that sends no body leaves the budget whole', async () => {
    const made = await listening();
    const idle = raw(made.port, withLength(invokeBody(2048)));
    await made.telemetry.recorded('http.server.active_requests', (value) => value === 1);
    expect(held(made)).toBe(0);
    const body = invokeBody(2048);
    const full = raw(made.port, withLength(body) + body);
    expect(await full.until(served)).toMatch(servedText);
    expect(idle.socket.destroyed).toBe(false);
  });

  it('the operator socket and host.fetch read bodies outside the budget', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'kw-op-'));
    directories.push(directory);
    const made = setup(
      { listen: { port: 0 }, maxBodyBytes: 2048, maxBodyBytesInFlight: 2048 },
      undefined,
      { operator: { socket: join(directory, 'run', 'operator.sock') } },
    );
    const { port, operatorSocket } = await made.host.listen();
    if (port === undefined || operatorSocket === undefined)
      throw new Error('the host is not listening');
    await holding({ ...made, port });
    const body = invokeBody(1000);
    const viaSocket = await requestSocket(operatorSocket, '/_keelwerk/v1/invoke', {
      method: 'POST',
      body,
    });
    expect(viaSocket.status).toBe(200);
    const viaFetch = await made.host.fetch(postJson('/_keelwerk/v1/invoke', body));
    expect(viaFetch.status).toBe(200);
  });
});
