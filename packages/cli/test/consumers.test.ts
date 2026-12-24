import { describe, expect, test } from 'vitest';
import { createFakeHost } from './support/fake-host.ts';
import { json, portalServer } from './support/portal-server.ts';
import { remoteProfileFiles } from './support/profile-files.ts';
import { runCliWith } from './support/run-cli-with.ts';

const scopeId = '00000000-0000-4000-8000-0000000000c2';

const lease = {
  namespace: 'ns-2',
  consumer: 'billing.mailer',
  leaseOwner: 'owner-7',
  leaseExpiresAt: '2026-12-24T10:00:00.000Z',
};
const parkedStream = {
  namespace: 'ns-2',
  consumer: 'billing.mailer',
  scopeId,
  streamType: 'invoice',
  streamId: 'inv-42',
  from: '17',
  attempts: 3,
  error: 'unavailable',
  parkedAt: '2026-12-24T09:00:00.000Z',
};

function setup(answer: unknown) {
  const bodies: Record<string, unknown>[] = [];
  const fake = createFakeHost({
    files: remoteProfileFiles,
    handler: portalServer({
      invoke: (body) => {
        bodies.push(body);
        return json({ ok: true, value: answer });
      },
    }),
  });
  return { fake, bodies };
}

const listOf = (truncated: boolean) => ({ items: [lease], parked: [parkedStream], truncated });

describe('consumers list and consumers unpark (21.9)', () => {
  test('consumers list sends core.consumerList and prints the consumers', async () => {
    const { fake, bodies } = setup(listOf(false));
    const run = await runCliWith(['consumers', 'list', '--output', 'json'], fake.host);
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({ action: 'core.consumerList', input: {} });
    expect(JSON.parse(run.stdout)).toEqual([lease]);
  });

  test('consumers list --parked prints the parked streams', async () => {
    const { fake } = setup(listOf(false));
    const run = await runCliWith(['consumers', 'list', '--parked', '--output', 'json'], fake.host);
    expect(run.code).toBe(0);
    expect(JSON.parse(run.stdout)).toEqual([parkedStream]);
  });

  test('a cut list says so; a whole list says nothing', async () => {
    const cut = setup(listOf(true));
    const cutRun = await runCliWith(['consumers', 'list', '--output', 'json'], cut.fake.host);
    expect(cutRun.code).toBe(0);
    expect(cutRun.stderr).toContain('the list is cut at 1000 rows');
    const whole = setup(listOf(false));
    const wholeRun = await runCliWith(['consumers', 'list', '--output', 'json'], whole.fake.host);
    expect(wholeRun.code).toBe(0);
    expect(wholeRun.stderr).not.toContain('cut');
  });

  test('consumers unpark sends core.unparkStream with the consumer, the stream, the namespace and the scope', async () => {
    const { fake, bodies } = setup('17');
    const run = await runCliWith(
      [
        'consumers',
        'unpark',
        'billing.mailer',
        'invoice',
        'inv-42',
        '--namespace',
        'ns-2',
        '--scope',
        scopeId,
        '--output',
        'json',
      ],
      fake.host,
    );
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({
      action: 'core.unparkStream',
      input: {
        consumer: 'billing.mailer',
        namespace: 'ns-2',
        scopeId,
        streamType: 'invoice',
        streamId: 'inv-42',
      },
    });
  });

  test.each([
    ['--namespace', ['--scope', scopeId]],
    ['--scope', ['--namespace', 'ns-2']],
  ])('consumers unpark without %s exits 2 and sends nothing', async (missing, given) => {
    const { fake, bodies } = setup(null);
    const run = await runCliWith(
      ['consumers', 'unpark', 'billing.mailer', 'invoice', 'inv-42', ...given],
      fake.host,
    );
    expect(run.code).toBe(2);
    expect(run.stderr).toContain(`${missing} is required`);
    expect(bodies).toEqual([]);
  });

  test('--tenant is refused for the consumers group: it works on the deployment', async () => {
    const { fake, bodies } = setup(listOf(false));
    const run = await runCliWith(['consumers', 'list', '--tenant', 'acme'], fake.host);
    expect(run.code).toBe(2);
    expect(run.stderr).toContain('--tenant does not apply to "consumers"');
    expect(bodies).toEqual([]);
  });
});
