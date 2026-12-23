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

describe('jobs replay and jobs discard', () => {
  test('jobs replay sends core.replayJob with the id and the namespace', async () => {
    const { fake, bodies } = setup({ replayed: true });
    const run = await runCliWith(
      ['jobs', 'replay', '41', '--namespace', 'ns-1', '--output', 'json'],
      fake.host,
    );
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({
      action: 'core.replayJob',
      input: { id: '41', namespace: 'ns-1' },
    });
    expect(JSON.parse(run.stdout)).toEqual({ replayed: true });
  });

  test('jobs replay leaves out the namespace when its flag is absent', async () => {
    const { fake, bodies } = setup({ replayed: false });
    const run = await runCliWith(['jobs', 'replay', '41'], fake.host);
    expect(run.code).toBe(0);
    expect(bodies[0]?.input).toEqual({ id: '41' });
  });

  test('jobs discard sends core.discardJob with the id and the namespace', async () => {
    const { fake, bodies } = setup({ discarded: true });
    const run = await runCliWith(
      ['jobs', 'discard', '42', '--namespace', 'ns-2', '--output', 'json'],
      fake.host,
    );
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({
      action: 'core.discardJob',
      input: { id: '42', namespace: 'ns-2' },
    });
    expect(JSON.parse(run.stdout)).toEqual({ discarded: true });
  });

  test('jobs discard leaves out the namespace when its flag is absent', async () => {
    const { fake, bodies } = setup({ discarded: false });
    const run = await runCliWith(['jobs', 'discard', '42'], fake.host);
    expect(run.code).toBe(0);
    expect(bodies[0]?.input).toEqual({ id: '42' });
  });

  test.each([['replay'], ['discard']])(
    '--tenant is refused for jobs %s: it works on the deployment',
    async (word) => {
      const { fake, bodies } = setup({});
      const run = await runCliWith(['jobs', word, '41', '--tenant', 'acme'], fake.host);
      expect(run.code).toBe(2);
      expect(run.stderr).toContain('--tenant');
      expect(bodies).toEqual([]);
    },
  );
});

describe('jobs replay and jobs discard over the operator socket', () => {
  let fixture: FixtureDeployment;

  beforeAll(async () => {
    fixture = await startFixtureDeployment({ app: libraryApp, host: httpHost() });
  });

  afterAll(async () => {
    await fixture.stop();
  });

  const run = (argv: readonly string[]) => {
    const fake = createFakeHost({ handler: fixture.handler, files: {}, stdin: '' });
    return runCliWith([...argv, '--socket', fixture.socket, '--output', 'json'], {
      ...fake.host,
      newId: () => crypto.randomUUID(),
    });
  };

  test('a dead letter is discarded and a second discard answers false', async () => {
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
    const id = await adapter.unit(namespace, deployment, (unit) =>
      unit.jobs.bury(
        {
          queue: 'buried',
          kind: 'action',
          run: { action: 'core.me', input: {} },
          scope: deployment,
          principal: { resolver: 'core.runtime', principalId: 'core.runtime' },
          causation: {},
          build: { id: 'test-build', revision: 1 },
          laneCap: 4,
          createdAt: Temporal.Now.instant(),
        },
        {
          kind: 'unavailable',
          code: 'core.unavailable',
          message: 'down',
          retryable: true,
          requestId: 'r',
        },
      ),
    );
    const first = await run(['jobs', 'discard', id, '--namespace', namespace.id]);
    expect(first.stderr).toBe('');
    expect(first.code).toBe(0);
    expect(JSON.parse(first.stdout)).toEqual({ discarded: true });
    const second = await run(['jobs', 'discard', id, '--namespace', namespace.id]);
    expect(second.code).toBe(0);
    expect(JSON.parse(second.stdout)).toEqual({ discarded: false });
    const replayed = await run(['jobs', 'replay', id, '--namespace', namespace.id]);
    expect(JSON.parse(replayed.stdout)).toEqual({ replayed: false });
  });
});
