import { libraryApp } from '@keelwerk/testing/fixtures';
import { httpHost } from '@keelwerk/transport-http';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { createFakeHost } from './support/fake-host.ts';
import { type FixtureDeployment, startFixtureDeployment } from './support/fixture-deployment.ts';
import { json, portalServer } from './support/portal-server.ts';
import { remoteProfileFiles } from './support/profile-files.ts';
import { runCliWith } from './support/run-cli-with.ts';

const scopeId = '00000000-0000-4000-8000-0000000000c1';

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

describe('jobs pause and jobs resume (S-121)', () => {
  test('jobs pause sends core.pauseQueue with the queue, the reason, the namespace and the scope id', async () => {
    const answer = { queue: 'commands', reason: 'maintenance' };
    const { fake, bodies } = setup(answer);
    const run = await runCliWith(
      [
        'jobs',
        'pause',
        'commands',
        '--reason',
        'maintenance',
        '--namespace',
        'ns-1',
        '--scope',
        scopeId,
        '--output',
        'json',
      ],
      fake.host,
    );
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({
      action: 'core.pauseQueue',
      input: { queue: 'commands', reason: 'maintenance', namespace: 'ns-1', scopeId },
    });
    expect(JSON.parse(run.stdout)).toEqual(answer);
  });

  test('jobs pause leaves out the namespace and the scope id when their flags are absent', async () => {
    const { fake, bodies } = setup({});
    const run = await runCliWith(['jobs', 'pause', 'effects', '--reason', 'why'], fake.host);
    expect(run.code).toBe(0);
    expect(bodies[0]?.input).toEqual({ queue: 'effects', reason: 'why' });
  });

  test('jobs resume sends core.resumeQueue with the queue, the namespace and the scope id', async () => {
    const { fake, bodies } = setup({ resumed: true });
    const run = await runCliWith(
      ['jobs', 'resume', 'commands', '--namespace', 'ns-1', '--scope', scopeId, '--output', 'json'],
      fake.host,
    );
    expect(run.code).toBe(0);
    expect(bodies[0]).toMatchObject({
      action: 'core.resumeQueue',
      input: { queue: 'commands', namespace: 'ns-1', scopeId },
    });
    expect(JSON.parse(run.stdout)).toEqual({ resumed: true });
  });

  test('jobs pause without --reason exits 2 and sends nothing', async () => {
    const { fake, bodies } = setup({});
    const run = await runCliWith(['jobs', 'pause', 'commands'], fake.host);
    expect(run.code).toBe(2);
    expect(run.stderr).toContain('--reason');
    expect(bodies).toEqual([]);
  });

  test('--tenant is refused for the jobs group: it works on the deployment', async () => {
    const { fake, bodies } = setup({});
    const run = await runCliWith(['jobs', 'resume', 'commands', '--tenant', 'acme'], fake.host);
    expect(run.code).toBe(2);
    expect(run.stderr).toContain('--tenant');
    expect(bodies).toEqual([]);
  });
});

describe('jobs pause and jobs resume over the operator socket', () => {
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

  test('a pause is stored and a resume removes it, answering resumed true then false', async () => {
    const paused = await run(['jobs', 'pause', 'commands', '--reason', 'maintenance']);
    expect(paused.stderr).toBe('');
    expect(paused.code).toBe(0);
    expect(JSON.parse(paused.stdout)).toMatchObject({
      queue: 'commands',
      namespace: null,
      scopeId: null,
      reason: 'maintenance',
    });
    const first = await run(['jobs', 'resume', 'commands']);
    expect(first.code).toBe(0);
    expect(JSON.parse(first.stdout)).toEqual({ resumed: true });
    const second = await run(['jobs', 'resume', 'commands']);
    expect(JSON.parse(second.stdout)).toEqual({ resumed: false });
  });
});
