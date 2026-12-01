import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { afterEach, expect, test } from 'vitest';
import { execRun } from '../exec-run.ts';
import { maskSecrets } from '../mask-secrets.ts';
import { publishPackages } from '../publish-packages.ts';
import type { PublishRow } from '../publish-row.ts';
import { releaseSummary, stoppedSummary } from '../release-summary.ts';
import { answerOf, leaks, plain, planted } from './support/planted-secrets.ts';
import { type Behaviour, envOf, fake, id, removeRoots, root } from './support/publish-fake.ts';

afterEach(removeRoots);

const { env: secrets, shapes } = planted(7);
const answer = answerOf(shapes);
const env = {
  ...secrets,
  ...envOf('JensPenneman/keelwerk', 'refs/heads/main', secrets.NODE_AUTH_TOKEN ?? ''),
};
// The token-less route: the job's token value is still in the environment, under another name.
const trustedEnv = Object.fromEntries([
  ...Object.entries(env),
  ['NODE_AUTH_TOKEN', ''],
  ['NPM_TOKEN', secrets.NODE_AUTH_TOKEN ?? ''],
  ['GITHUB_ACTIONS', 'true'],
]);

/** Runs one call site with the planted answer and returns everything that reached an output. */
async function printed(
  behaviour: Behaviour,
  options: { dryRun: boolean; trusted?: boolean } = { dryRun: false },
): Promise<string[]> {
  const out: string[] = [];
  const { run } = fake(behaviour);
  const texts: string[] = [];
  let rows: readonly PublishRow[] = [];
  try {
    rows = await publishPackages({
      root: root(),
      tarballs: '/t',
      dryRun: options.dryRun,
      env: options.trusted ? trustedEnv : env,
      run,
      write: (text) => out.push(text),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    texts.push(
      message,
      stoppedSummary({
        version: '0.1.0',
        mode: 'staged',
        dryRun: options.dryRun,
        message,
        names: ['@x/a'],
      }),
    );
  }
  texts.push(
    ...out,
    JSON.stringify(rows),
    releaseSummary({ version: '0.1.0', mode: 'staged', dryRun: options.dryRun, rows }),
  );
  return texts;
}

const sites: readonly [string, Behaviour, { dryRun: boolean; trusted?: boolean }][] = [
  ['a failed dry run', { dry: () => ({ code: 1, output: answer }) }, { dryRun: true }],
  [
    'a dry run without the trusted exchange',
    { dry: () => ({ code: 0, output: answer }), view: () => ({ code: 0, output: '"x"' }) },
    { dryRun: true, trusted: true },
  ],
  [
    'a stage without the trusted exchange',
    {
      dry: () => ({ code: 0, output: 'npm verbose oidc Successfully retrieved and set token' }),
      stage: () => ({ code: 0, output: answer }),
    },
    { dryRun: false, trusted: true },
  ],
  ['a failed stage', { stage: () => ({ code: 1, output: answer }) }, { dryRun: false }],
  [
    'a successful stage',
    { stage: (name) => ({ code: 0, output: `+ ${name} (staged with id ${id})\n${answer}` }) },
    { dryRun: false },
  ],
  [
    'stage list in token mode',
    { stage: () => ({ code: 0, output: 'staged' }), list: () => ({ code: 0, output: answer }) },
    { dryRun: false },
  ],
  ['npm --version in a refusal', { npm: answer }, { dryRun: false }],
];

for (const [site, behaviour, options] of sites) {
  test(`no piece of any planted secret reaches an output: ${site}`, async () => {
    const texts = await printed(behaviour, options);
    // The test plants what it claims to plant: every piece is in the answer once escape codes are gone.
    for (const piece of shapes.flatMap((shape) => shape.pieces)) {
      expect(plain(answer)).toContain(piece);
    }
    expect(leaks(texts.join('\n'), shapes)).toEqual([]);
  });
}

test('a secret that a process writes in two chunks is masked', async () => {
  const core = planted(11).shapes[0]?.pieces[0] ?? '';
  const script = `process.stdout.write('npm_${core.slice(0, 17)}', () => process.stdout.write('${core.slice(17)}\\n'));`;
  const result = await execRun({})(process.execPath, ['-e', script]);
  expect(result.output).toContain(core);
  expect(maskSecrets(result.output, {})).toBe('***\n');
});

test('npm text cannot start a workflow command', async () => {
  const hostile = '::stop-commands::abc\n  ::add-mask::x\n::error::boom\nnpm error code E1';
  const texts = await printed({ stage: () => ({ code: 1, output: hostile }) });
  const lines = texts.flatMap((text) => text.split('\n')).map((line) => line.trim());
  const commands = lines.filter((line) => line.startsWith('::'));
  expect(commands).toEqual(['::group::npm output: @x/a', '::endgroup::']);
});

test('npm runs at one place of publish-packages.ts, the masked one', () => {
  const source = readFileSync(
    join(dirname(fileURLToPath(import.meta.url)), '..', 'publish-packages.ts'),
    'utf8',
  );
  expect(source.match(/run\('npm'/g)).toHaveLength(1);
});
