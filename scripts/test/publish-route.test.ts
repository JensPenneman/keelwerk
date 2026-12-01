import { afterEach, expect, test } from 'vitest';
import { publishPackages } from '../publish-packages.ts';
import { releaseSummary } from '../release-summary.ts';
import { type Behaviour, envOf, fake, id, removeRoots, root } from './support/publish-fake.ts';

afterEach(removeRoots);

const exchange = 'npm verbose oidc Successfully retrieved and set token';
const refused = 'npm verbose oidc Failed token exchange request with body message: not found';
const main = 'refs/heads/main';
const inActions = (env: Record<string, string>): Record<string, string> =>
  Object.fromEntries([...Object.entries(env), ['GITHUB_ACTIONS', 'true']]);
const trusted = (ref = main): Record<string, string> =>
  inActions(envOf('JensPenneman/keelwerk', ref, ''));
const withToken = inActions(envOf('JensPenneman/keelwerk', main, 'a-token-to-use'));
const staged = (name: string, line = exchange): { code: number; output: string } => ({
  code: 0,
  output: `${line}\n+ ${name}@0.1.0 (staged with id ${id})\n`,
});
const exchanging = { code: 0, output: `${exchange}\n` };
// @x/b has no trusted publisher: its dry run shows no exchange.
const dry = (name: string) => (name === '@x/b' ? { code: 0, output: `${refused}\n` } : exchanging);
// The released version is missing everywhere. The registry does not know `fresh`; it knows `placeholder` by its pre-release alone; the rest has releases.
const known =
  (fresh: string, placeholder = ''): NonNullable<Behaviour['view']> =>
  (name, args) => {
    if (!args.includes('versions')) return { code: 1, output: 'E404' };
    if (name === fresh) return { code: 1, output: 'E404' };
    return {
      code: 0,
      output: name === placeholder ? '["0.0.0-stage"]' : '["0.0.1","0.0.0-stage"]',
    };
  };

function start(env: Record<string, string>, dryRun: boolean, behaviour: Behaviour) {
  const log: string[] = [];
  const { run, calls } = fake(behaviour);
  const result = publishPackages({
    root: root(),
    tarballs: '/t',
    dryRun,
    env,
    run,
    write: (text) => log.push(text),
  });
  return { result, log, calls };
}

test('without a token a dry run that shows no exchange stops before any stage', async () => {
  const { result, log, calls } = start(trusted(), false, { dry, view: known('') });
  await expect(result).rejects.toThrow(
    `the dry run of @x/b@0.1.0 failed: no trusted exchange: ${refused}`,
  );
  expect(log).toHaveLength(1);
  expect(
    calls.filter((call) => call.includes('stage publish') && !call.includes('--dry-run')),
  ).toEqual([]);
  const silent = start(trusted(), false, { dry: () => ({ code: 0, output: '' }), view: known('') });
  await expect(silent.result).rejects.toThrow('no trusted exchange: npm printed no oidc line');
});

test('a dry run needs no exchange outside the Actions', async () => {
  const rows = await start(envOf('JensPenneman/keelwerk', main, ''), true, { dry }).result;
  expect(rows.map((row) => [row.outcome, row.detail])).toEqual(
    Array(3).fill(['dry run', undefined]),
  );
});

test('with a token a dry run whose exchange failed says so in its row, as a stage does', async () => {
  const rows = await start(withToken, true, { dry }).result;
  expect(rows.map((row) => [row.outcome, row.detail])).toEqual([
    ['dry run', undefined],
    ['dry run', 'through NODE_AUTH_TOKEN; the trusted exchange failed'],
    ['dry run', undefined],
  ]);
});

test('a dry run outside the pipeline does not carry the heading of a proven trusted route', () => {
  const input = { version: '0.1.0', mode: 'trusted', dryRun: true, rows: [] } as const;
  expect(releaseSummary({ ...input, routeChecked: false })).toContain(
    '## keelwerk 0.1.0: trusted, dry run (the trusted route was not checked: outside the pipeline)\n',
  );
  expect(releaseSummary({ ...input, routeChecked: true })).toContain(
    '## keelwerk 0.1.0: trusted, dry run\n',
  );
  expect(releaseSummary({ ...input, mode: 'staged', routeChecked: false })).toContain(
    '## keelwerk 0.1.0: staged, dry run\n',
  );
  expect(releaseSummary({ ...input, dryRun: false, routeChecked: false })).toContain(
    '## keelwerk 0.1.0: trusted\n',
  );
});

test('a stage that went through the token says so', async () => {
  const rows = await start(withToken, false, { stage: (name) => staged(name, 'npm verbose cli') })
    .result;
  expect(rows.map((row) => [row.outcome, row.detail])).toEqual(
    Array(3).fill(['staged', 'through NODE_AUTH_TOKEN; the trusted exchange failed']),
  );
  const exchanged = await start(withToken, false, { stage: (name) => staged(name) }).result;
  expect(exchanged.map((row) => row.detail)).toEqual([undefined, undefined, undefined]);
});

test('a stage without the exchange and without a token never passes for the trusted route', async () => {
  const behaviour = {
    dry: () => exchanging,
    stage: (name: string) => staged(name, 'npm verbose cli'),
  };
  const rows = await start(trusted(), false, behaviour).result;
  expect(rows.map((row) => row.outcome)).toEqual(['failed', 'not attempted', 'not attempted']);
  expect(rows[0]?.detail).toBe('not through the trusted exchange: npm printed no oidc line');
  expect(rows[0]?.stageId).toBe(id);
});

// A new package has no released version: the registry does not know it, or only by its pre-release placeholder.
test.each([
  ['unknown to the registry', known('@x/b')],
  ['known by a pre-release alone', known('', '@x/b')],
])(
  'a new package, %s, without a trusted publisher warns on main and fails everywhere else',
  async (_, view) => {
    const behaviour = { dry, view };
    const rows = await start(trusted(), true, behaviour).result;
    expect(rows.map((row) => row.outcome)).toEqual(['dry run', 'dry run', 'dry run']);
    expect(rows[1]?.detail).toMatch(
      /^warning: no trusted exchange; a package with no released version cannot have a trusted publisher before its first publish: that publish needs the token/,
    );
    const summary = releaseSummary({ version: '0.1.0', mode: 'trusted', dryRun: true, rows });
    expect(summary).toContain('| @x/b | 0.1.0 | on | dry run: warning: ');
    const branch = trusted('refs/heads/release-please--branches--main');
    const advice = 'cannot have a trusted publisher before its first publish';
    await expect(start(branch, true, behaviour).result).rejects.toThrow(advice);
    await expect(start(trusted(), false, behaviour).result).rejects.toThrow(advice);
  },
);

test('a package with a released version fails without a trusted exchange, on main too', async () => {
  await expect(start(trusted(), true, { dry, view: known('') }).result).rejects.toThrow(
    `@x/b@0.1.0 failed: no trusted exchange: ${refused}`,
  );
});

test('lines that npm prints next to the list of versions do not change whether a package is new', async () => {
  const notice =
    'npm notice New major version of npm available! 10.0.0 -> 11.0.0\nnpm warn config [deprecated]';
  const view =
    (versions: string): NonNullable<Behaviour['view']> =>
    (_, args) =>
      args.includes('versions')
        ? {
            code: 0,
            output: `${notice}\n${versions}\nnpm notice Run npm install -g npm to update\n`,
          }
        : { code: 1, output: 'E404' };
  const placeholder = await start(trusted(), true, { dry, view: view('[\n  "0.0.0-stage"\n]') })
    .result;
  expect(placeholder[1]?.detail).toMatch(/^warning: no trusted exchange; /);
  await expect(
    start(trusted(), true, { dry, view: view('[\n  "0.0.0-stage",\n  "0.1.0"\n]') }).result,
  ).rejects.toThrow(`@x/b@0.1.0 failed: no trusted exchange: ${refused}`);
  // Without any answer the reading stays loud: the run fails.
  await expect(start(trusted(), true, { dry, view: view('') }).result).rejects.toThrow(
    'no trusted exchange',
  );
});
