import { afterEach, expect, test } from 'vitest';
import type { ProcessRun } from '../process-run.ts';
import { publishPackages } from '../publish-packages.ts';
import { exitCodeOf } from '../publish-row.ts';
import { releaseSummary } from '../release-summary.ts';
import { packageFixture } from './support/package-fixture.ts';
import { envOf, fake, id, manifestOf, removeRoots, root, track } from './support/publish-fake.ts';

afterEach(removeRoots);

const real = envOf('JensPenneman/keelwerk', 'refs/heads/main', 'token');

/** What npm's answers wrote to the log, one entry per write. */
const log: string[] = [];

function options(
  extra: { dryRun: boolean; env?: Record<string, string | undefined> },
  run: ProcessRun,
) {
  log.length = 0;
  return {
    root: root(),
    tarballs: '/t',
    dryRun: extra.dryRun,
    env: extra.env ?? real,
    run,
    write: (text: string) => log.push(text),
  };
}

const writes = (calls: readonly string[]): string[] =>
  calls.filter((call) => call.includes('stage publish') && !call.includes('--dry-run'));

test('a dry run checks and dry-runs every tarball and stages none', async () => {
  const { run, calls } = fake();
  const rows = await publishPackages(options({ dryRun: true, env: {} }, run));
  expect(rows.map((row) => [row.name, row.outcome])).toEqual([
    ['@x/a', 'dry run'],
    ['@x/b', 'dry run'],
    ['@x/c', 'dry run'],
  ]);
  expect(calls.filter((call) => call.includes('--dry-run'))).toHaveLength(3);
  expect(writes(calls)).toEqual([]);
});

test('a dry run is not refused on a scratch branch', async () => {
  const { run } = fake();
  const env = envOf('someone/fork', 'refs/heads/scratch', '');
  await expect(publishPackages(options({ dryRun: true, env }, run))).resolves.toHaveLength(3);
});

test('a tarball problem stops the run before anything is staged', async () => {
  const { run, calls } = fake({
    tarball: (name) => manifestOf(name, 'b', name === '@x/b' ? { engines: {} } : {}),
  });
  await expect(publishPackages(options({ dryRun: false }, run))).rejects.toThrow(
    '@x/b: engines.node is not >=26',
  );
  expect(writes(calls)).toEqual([]);
});

test('a command file without an interpreter line stops the run before anything is staged', async () => {
  const tarball = (name: string): object =>
    manifestOf(name, name.slice(-1), { bin: { x: './dist/bin.js' } });
  const good = fake({ tarball });
  await expect(publishPackages(options({ dryRun: false }, good.run))).resolves.toHaveLength(3);
  const { run, calls } = fake({ tarball, binHead: 'import "./index.js";\n' });
  await expect(publishPackages(options({ dryRun: false }, run))).rejects.toThrow(
    '@x/a: bin file dist/bin.js does not start with an interpreter line',
  );
  expect(writes(calls)).toEqual([]);
});

test('a failing dry run stops the run before anything is staged', async () => {
  const { run, calls } = fake({
    dry: (name) =>
      name === '@x/b' ? { code: 1, output: 'E400 bad tarball\n' } : { code: 0, output: '' },
  });
  await expect(publishPackages(options({ dryRun: false }, run))).rejects.toThrow(
    'the dry run of @x/b@0.1.0 failed: E400 bad tarball',
  );
  expect(writes(calls)).toEqual([]);
});

test('stages in dependency order with provenance, public access and tag latest', async () => {
  const { run, calls } = fake();
  const rows = await publishPackages(options({ dryRun: false }, run));
  expect(rows.map((row) => [row.name, row.outcome, row.stageId])).toEqual([
    ['@x/a', 'staged', id],
    ['@x/b', 'staged', id],
    ['@x/c', 'staged', id],
  ]);
  const staged = writes(calls);
  expect(staged.map((call) => /x-([abc])-/.exec(call)?.[1])).toEqual(['a', 'b', 'c']);
  for (const call of staged) expect(call).toContain('--provenance --access public --tag latest');
  expect(calls.some((call) => call.startsWith('npm publish'))).toBe(false);
});

test('a rerun skips versions that are published or staged', async () => {
  const { run, calls } = fake({
    view: (name) =>
      name === '@x/a' ? { code: 0, output: '"0.1.0"' } : { code: 1, output: 'E404' },
    list: (name) => ({
      code: 0,
      output: name === '@x/b' ? JSON.stringify([{ version: '0.1.0', id }]) : '[]',
    }),
  });
  const rows = await publishPackages(options({ dryRun: false }, run));
  expect(rows.map((row) => [row.outcome, row.stageId])).toEqual([
    ['already published', undefined],
    ['already staged', id],
    ['staged', id],
  ]);
  expect(writes(calls)).toHaveLength(1);
});

test('the first failure stops the run and leaves the rest not attempted', async () => {
  const { run } = fake({
    stage: (name) =>
      name === '@x/b'
        ? { code: 1, output: 'npm error\nnpm error E403 forbidden\n' }
        : { code: 0, output: `+ ${name}@0.1.0 (staged with id ${id})` },
  });
  const rows = await publishPackages(options({ dryRun: false }, run));
  expect(rows.map((row) => row.outcome)).toEqual(['staged', 'failed', 'not attempted']);
  expect(rows[1]?.detail).toBe('npm error E403 forbidden');
});

const taken =
  'npm error code E403\nnpm error 403 You cannot publish over the previously published versions: 0.1.0';

const stage = () => ({ code: 1, output: taken });
const trusted = envOf('JensPenneman/keelwerk', 'refs/heads/main', '');

test("a refusal that rests on the registry's words alone is not a success: the run goes on and ends with exit 1", async () => {
  const { run, calls } = fake({ stage });
  const rows = await publishPackages(options({ dryRun: false, env: trusted }, run));
  expect(rows.map((row) => row.outcome)).toEqual(Array(3).fill('refused as staged'));
  expect(rows[0]?.detail).toContain("seen from the registry's refusal: npm error code E403 / ");
  expect(writes(calls)).toHaveLength(3);
  expect(calls.some((call) => call.includes('stage list'))).toBe(false);
  expect(exitCodeOf(rows)).toBe(1);
  expect(exitCodeOf(rows.map((row) => ({ ...row, outcome: 'already staged' as const })))).toBe(0);
  const summary = releaseSummary({ version: '0.1.0', mode: 'trusted', dryRun: false, rows });
  expect(summary).toContain('3 packages were refused as already staged');
  expect(summary).toContain('the pipeline cannot confirm this');
  expect(summary).toContain(
    'must list exactly these versions before anything is approved: @x/a@0.1.0, @x/b@0.1.0, @x/c@0.1.0.',
  );
});

test("with a token the registry's listing of staged versions confirms the refusal", async () => {
  // The listing is empty at the first look and names the version after the refusal.
  const looks = new Map<string, number>();
  const list = (name: string) => {
    looks.set(name, (looks.get(name) ?? 0) + 1);
    return { code: 0, output: looks.get(name) === 1 ? '[]' : '[{"version":"0.1.0"}]' };
  };
  const rows = await publishPackages(options({ dryRun: false }, fake({ stage, list }).run));
  expect(rows.map((row) => row.outcome)).toEqual(Array(3).fill('already staged'));
  expect(exitCodeOf(rows)).toBe(0);
  // A listing that does not name it leaves the refusal unconfirmed.
  const unlisted = await publishPackages(options({ dryRun: false }, fake({ stage }).run));
  expect(unlisted.map((row) => row.outcome)).toEqual(Array(3).fill('refused as staged'));
});

test('a refusal is already published when npm view finds the version public', async () => {
  let looks = 0;
  const view = (name: string) => {
    if (name === '@x/b') looks += 1;
    return looks > 1 && name === '@x/b'
      ? { code: 0, output: '"0.1.0"' }
      : { code: 1, output: 'E404' };
  };
  const rows = await publishPackages(
    options({ dryRun: false, env: trusted }, fake({ stage, view }).run),
  );
  expect(rows.map((row) => row.outcome)).toEqual([
    'refused as staged',
    'already published',
    'refused as staged',
  ]);
});

// Only npm's error lines decide: the same words in its verbose lines, and error lines that are not about a taken version, decide nothing.
test.each([
  [
    'verbose lines that say already staged',
    'npm verbose the version was already staged, already published and already exists\nnpm error code E403\nnpm error 403 Forbidden - PUT @x/a',
    'npm error code E403 / npm error 403 Forbidden - PUT @x/a',
  ],
  [
    'a conflict by its number alone',
    'npm error code E409\nnpm error 409 Conflict - PUT @x/a - Conflict',
    'npm error code E409 / npm error 409 Conflict - PUT @x/a - Conflict',
  ],
  [
    'another thing that is already so',
    'npm error code E401\nnpm error 401 the token was already revoked',
    'npm error code E401 / npm error 401 the token was already revoked',
  ],
])('a refusal in other words stops the run: %s', async (_, output, detail) => {
  const { run } = fake({ stage: () => ({ code: 1, output }) });
  const rows = await publishPackages(options({ dryRun: false, env: trusted }, run));
  expect(rows.map((row) => row.outcome)).toEqual(['failed', 'not attempted', 'not attempted']);
  expect(rows[0]?.detail).toBe(detail);
});

test('trusted mode stages without a token and never runs npm stage list', async () => {
  const { run, calls } = fake({
    stage: (name) => ({
      code: 0,
      output: `npm verbose oidc Successfully retrieved and set token\n+ ${name}@0.1.0 (staged)`,
    }),
  });
  const env = envOf('JensPenneman/keelwerk', 'refs/heads/main', '');
  const rows = await publishPackages(options({ dryRun: false, env }, run));
  expect(rows.map((row) => row.outcome)).toEqual(['staged', 'staged', 'staged']);
  expect(calls.some((call) => call.includes('stage list'))).toBe(false);
});

test('a real run from a fork is refused before any npm call that writes', async () => {
  const { run, calls } = fake();
  const env = envOf('someone/keelwerk', 'refs/heads/main', 'token');
  await expect(publishPackages(options({ dryRun: false, env }, run))).rejects.toThrow(
    'refused: stages only in JensPenneman/keelwerk, not in someone/keelwerk',
  );
  expect(writes(calls)).toEqual([]);
});

test('the stage id comes from the stage output, else from npm stage list', async () => {
  const other = '99999999-8888-7777-6666-555555555555';
  const asked = new Set<string>();
  const { run } = fake({
    stage: (name) => ({
      code: 0,
      output: name === '@x/a' ? `+ ${name} (staged with id ${id})` : '+ staged',
    }),
    list: (name) => {
      // The first question per package is the rerun check; it finds nothing yet.
      const first = !asked.has(name);
      asked.add(name);
      return {
        code: 0,
        output: first ? '[]' : JSON.stringify([{ version: '0.1.0', uuid: other }]),
      };
    },
  });
  const rows = await publishPackages(options({ dryRun: false }, run));
  expect(rows.map((row) => row.stageId)).toEqual([id, other, other]);
});

test('a package version that differs from the release version is refused', async () => {
  const dir = track(
    packageFixture([{ directory: 'a', manifest: { name: '@x/a', version: '0.2.0' } }]),
  );
  const { run } = fake();
  await expect(
    publishPackages({ root: dir, tarballs: '/t', dryRun: true, env: {}, run, write: () => 0 }),
  ).rejects.toThrow('package versions differ from 0.1.0: @x/a@0.2.0');
});

const refusal = [
  'npm verbose cli /usr/bin/node',
  'npm error code E403',
  'npm error 403 Forbidden - PUT https://registry.npmjs.org/-/stage/package/@x%2fb',
  'npm error A complete log of this run can be found in: /home/runner/.npm/_logs/1.log',
].join('\n');
const group = (title: string, lines: readonly string[]): string =>
  `::group::npm output: ${title}\n${lines.map((line) => `| ${line}`).join('\n')}\n::endgroup::\n`;

test('a failed stage shows npm whole answer in one group and names its error code', async () => {
  const { run } = fake({
    stage: (name) =>
      name === '@x/b'
        ? { code: 1, output: `${refusal}\n` }
        : { code: 0, output: `+ ${name}@0.1.0 (staged with id ${id})\n` },
  });
  const rows = await publishPackages(options({ dryRun: false }, run));
  expect(log).toContain(group('@x/b', refusal.split('\n')));
  expect(log.filter((text) => text.startsWith('::group::npm output: @x/b'))).toHaveLength(1);
  expect(rows[1]?.detail).toBe(
    'npm error code E403 / npm error 403 Forbidden - PUT https://registry.npmjs.org/-/stage/package/@x%2fb',
  );
});

test('a failed dry run shows its group and throws with the error code line', async () => {
  const { run, calls } = fake({
    dry: (name) => (name === '@x/b' ? { code: 1, output: refusal } : { code: 0, output: '' }),
  });
  await expect(publishPackages(options({ dryRun: false }, run))).rejects.toThrow(
    'the dry run of @x/b@0.1.0 failed: npm error code E403 / npm error 403 Forbidden',
  );
  expect(log).toEqual([group('@x/b dry run', refusal.split('\n'))]);
  expect(writes(calls)).toEqual([]);
});

test('every stage call is verbose and no other npm call is', async () => {
  const { run, calls } = fake();
  await publishPackages(options({ dryRun: false }, run));
  const stages = calls.filter((call) => call.includes('stage publish'));
  expect(stages).toHaveLength(6);
  for (const call of stages) expect(call).toContain('--loglevel=verbose');
  for (const call of calls.filter((call) => !call.includes('stage publish'))) {
    expect(call).not.toContain('--loglevel');
  }
});

test('a successful stage shows its answer in a group too', async () => {
  const { run } = fake();
  await publishPackages(options({ dryRun: false }, run));
  expect(log).toEqual(
    ['@x/a', '@x/b', '@x/c'].map((name) => group(name, [`+ ${name}@0.1.0 (staged with id ${id})`])),
  );
});
