import { libraryApp } from '@keelwerk/testing/fixtures';
import { httpHost } from '@keelwerk/transport-http';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createFakeHost } from './support/fake-host.ts';
import { type FixtureDeployment, startFixtureDeployment } from './support/fixture-deployment.ts';
import { json, portalServer } from './support/portal-server.ts';
import { remoteProfileFiles } from './support/profile-files.ts';
import { runCliWith } from './support/run-cli-with.ts';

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

const record = {
  id: '7',
  namespace: 'ns-a',
  queue: 'commands',
  state: 'dead',
  kind: 'action',
  runs: 'library.lend',
};

describe('jobs stats, lanes, list and explain (21.9)', () => {
  test('jobs stats sends core.jobStats with its flags and prints the items', async () => {
    const items = [{ namespace: 'ns-a', queue: 'commands', dead: 1 }];
    const { fake, bodies } = setup({ items });
    const run = await runCliWith(
      [
        'jobs',
        'stats',
        '--queue',
        'commands',
        '--namespace',
        'ns-a',
        '--backend',
        'b1',
        '--output',
        'json',
      ],
      fake.host,
    );
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({
      action: 'core.jobStats',
      input: { queue: 'commands', namespace: 'ns-a', backendId: 'b1' },
    });
    expect(JSON.parse(run.stdout)).toEqual(items);
  });

  test('jobs lanes sends core.jobLanes with its limit and notes a cut list', async () => {
    const items = [{ namespace: 'ns-a', id: '1', due: 3 }];
    const { fake, bodies } = setup({ items, truncated: true });
    const run = await runCliWith(['jobs', 'lanes', '--limit', '5', '--output', 'json'], fake.host);
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({ action: 'core.jobLanes', input: { limit: 5 } });
    expect(JSON.parse(run.stdout)).toEqual(items);
    expect(run.stderr).toContain('the list is cut at 5 rows');
  });

  test('jobs lanes sends its queue and namespace', async () => {
    const { fake, bodies } = setup({ items: [], truncated: false });
    const run = await runCliWith(
      ['jobs', 'lanes', '--queue', 'commands', '--namespace', 'ns-a', '--output', 'json'],
      fake.host,
    );
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({ action: 'core.jobLanes' });
    expect(bodies[0]?.input).toEqual({ queue: 'commands', namespace: 'ns-a' });
  });

  test('jobs lanes prints the namespace next to the id', async () => {
    const lane = {
      id: '3',
      namespace: 'ns-a',
      scopeId: 'scope-1',
      capabilities: ['smtp-out'],
      queued: 2,
      running: 0,
      due: 2,
      oldestDueAt: '2026-11-19T10:00:00Z',
    };
    const { fake } = setup({ items: [lane], truncated: false });
    const run = await runCliWith(['jobs', 'lanes', '--output', 'table'], fake.host);
    expect(run.code).toBe(0);
    const header = run.stdout.split('\n')[0] ?? '';
    expect(header.trim().split(/\s+/).slice(0, 2)).toEqual(['ID', 'NAMESPACE']);
  });

  test('jobs list sends an empty input by default and prints the namespace next to the id', async () => {
    const { fake, bodies } = setup({ items: [record], truncated: false });
    const run = await runCliWith(['jobs', 'list', '--output', 'table'], fake.host);
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({ action: 'core.jobList', input: {} });
    const header = run.stdout.split('\n')[0] ?? '';
    expect(header.trim().split(/\s+/).slice(0, 2)).toEqual(['ID', 'NAMESPACE']);
    expect(run.stdout).toContain('ns-a');
  });

  test('jobs list sends its filters', async () => {
    const { fake, bodies } = setup({ items: [], truncated: true });
    const run = await runCliWith(
      [
        'jobs',
        'list',
        '--queue',
        'timers',
        '--namespace',
        'ns-a',
        '--state',
        'scheduled',
        '--limit',
        '10',
        '--output',
        'json',
      ],
      fake.host,
    );
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({
      action: 'core.jobList',
      input: { queue: 'timers', namespace: 'ns-a', state: 'scheduled', limit: 10 },
    });
    expect(run.stderr).toContain('the list is cut at 10 rows');
  });

  test('jobs explain sends the id and the namespace and prints the document', async () => {
    const answer = { id: '7', namespace: 'ns-a', state: 'available', waitingFor: 'slot' };
    const { fake, bodies } = setup(answer);
    const run = await runCliWith(
      ['jobs', 'explain', '7', '--namespace', 'ns-a', '--output', 'json'],
      fake.host,
    );
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({
      action: 'core.jobExplanation',
      input: { id: '7', namespace: 'ns-a' },
    });
    expect(bodies[0]?.input).toEqual({ id: '7', namespace: 'ns-a' });
    expect(JSON.parse(run.stdout)).toEqual(answer);
  });

  test('jobs explain without --namespace sends the id alone', async () => {
    const { fake, bodies } = setup({ id: '7' });
    const run = await runCliWith(['jobs', 'explain', '7', '--output', 'json'], fake.host);
    expect(run.code).toBe(0);
    expect(bodies[0]?.input).toEqual({ id: '7' });
  });

  test.each([['0'], ['-1'], ['1.5'], ['many']])(
    'jobs list --limit %s exits 2 and sends nothing',
    async (limit) => {
      const { fake, bodies } = setup({ items: [] });
      const run = await runCliWith(['jobs', 'list', '--limit', limit], fake.host);
      expect(run.code).toBe(2);
      expect(run.stderr).toContain('--limit');
      expect(bodies).toEqual([]);
    },
  );

  test('jobs lanes --limit 0 exits 2 and sends nothing', async () => {
    const { fake, bodies } = setup({ items: [] });
    const run = await runCliWith(['jobs', 'lanes', '--limit', '0'], fake.host);
    expect(run.code).toBe(2);
    expect(bodies).toEqual([]);
  });

  test('--tenant exits 2: the jobs work on the deployment', async () => {
    const { fake, bodies } = setup({ items: [] });
    const run = await runCliWith(['jobs', 'list', '--tenant', 'acme'], fake.host);
    expect(run.code).toBe(2);
    expect(bodies).toEqual([]);
  });

  test.each(['stats', 'lanes', 'explain 7'])(
    'jobs %s --tenant exits 2 and sends nothing',
    async (command) => {
      const { fake, bodies } = setup({ items: [] });
      const run = await runCliWith(['jobs', ...command.split(' '), '--tenant', 'acme'], fake.host);
      expect(run.code).toBe(2);
      expect(bodies).toEqual([]);
    },
  );

  test('a cut answer without --limit notes the default cut: 20 lanes, 100 jobs', async () => {
    const lanes = setup({ items: [], truncated: true });
    const runLanes = await runCliWith(['jobs', 'lanes', '--output', 'json'], lanes.fake.host);
    expect(lanes.bodies[0]?.input).toEqual({});
    expect(runLanes.stderr).toContain('the list is cut at 20 rows');
    const list = setup({ items: [], truncated: true });
    const runList = await runCliWith(['jobs', 'list', '--output', 'json'], list.fake.host);
    expect(list.bodies[0]?.input).toEqual({});
    expect(runList.stderr).toContain('the list is cut at 100 rows');
  });
});

describe('over the operator socket', () => {
  let fixture: FixtureDeployment;
  beforeAll(async () => {
    fixture = await startFixtureDeployment({ app: libraryApp, host: httpHost() });
  });
  afterAll(async () => {
    await fixture.stop();
  });
  const hostFor = () => {
    const fake = createFakeHost({ handler: fixture.handler, files: {}, stdin: '' });
    return { ...fake, host: { ...fake.host, newId: () => crypto.randomUUID() } };
  };

  test.each([['stats'], ['list'], ['lanes']])('jobs %s answers an array', async (word) => {
    const run = await runCliWith(
      ['jobs', word, '--socket', fixture.socket, '--output', 'json'],
      hostFor().host,
    );
    expect(run.stderr).toBe('');
    expect(run.code).toBe(0);
    expect(Array.isArray(JSON.parse(run.stdout))).toBe(true);
  });

  test('a dead job shows in stats and list and explains as dead', async () => {
    const adapter = fixture.adapters.get('control');
    if (adapter === undefined) throw new Error('the control adapter was not opened');
    const namespace = {
      id: 'ns-control',
      placementId: 'control',
      appId: 'core',
      tenantId: null,
      root: 'kw__control',
    };
    const deployment = { level: 'deployment' } as const;
    const failure = {
      kind: 'unavailable',
      code: 'core.unavailable',
      message: 'down',
      retryable: true,
      requestId: 'r',
    } as const;
    const id = await adapter.unit(namespace, deployment, (unit) =>
      unit.jobs.enqueue({
        queue: 'inspected',
        kind: 'action',
        run: { action: 'core.me', input: {} },
        scope: deployment,
        principal: { resolver: 'core.runtime', principalId: 'core.runtime' },
        causation: {},
        build: { id: 'test-build', revision: 1 },
        laneCap: 4,
        createdAt: Temporal.Now.instant(),
      }),
    );
    await adapter.unit(namespace, { level: 'namespace', reason: 'test' }, async (unit) => {
      const taken = await unit.jobs.take('inspected', 'w1', {
        limit: 10,
        capabilitySets: [''],
        maxRevision: 100,
        leaseMs: 60_000,
      });
      const mine = taken.jobs.find((entry) => entry.id === id);
      if (mine === undefined) throw new Error('the job was not taken');
      await unit.jobs.complete(mine.attempt, 'w1', { kind: 'dead', error: failure });
    });
    const ask = async (...words: string[]) => {
      const run = await runCliWith(
        ['jobs', ...words, '--socket', fixture.socket, '--output', 'json'],
        hostFor().host,
      );
      expect(run.stderr).toBe('');
      expect(run.code).toBe(0);
      return JSON.parse(run.stdout) as Record<string, unknown> | Record<string, unknown>[];
    };
    const stats = (await ask('stats', '--queue', 'inspected')) as Record<string, unknown>[];
    expect(stats.find((item) => item.namespace === namespace.id)).toMatchObject({ dead: 1 });
    const listed = (await ask('list', '--queue', 'inspected')) as Record<string, unknown>[];
    expect(listed.find((item) => item.id === id)).toMatchObject({
      namespace: namespace.id,
      state: 'dead',
    });
    expect(await ask('explain', id, '--namespace', namespace.id)).toMatchObject({
      id,
      state: 'dead',
    });
  });
});
