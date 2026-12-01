import { appendFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';
import { checkTarballs } from './check-tarballs.ts';
import { execRun } from './exec-run.ts';
import { failureLine } from './failure-line.ts';
import { maskSecrets } from './mask-secrets.ts';
import type { ProcessRun } from './process-run.ts';
import type { PublishOptions } from './publish-options.ts';
import { publishOrder } from './publish-order.ts';
import { publishRefusal } from './publish-refusal.ts';
import { exitCodeOf, type PublishRow } from './publish-row.ts';
import { releaseSummary, stoppedSummary } from './release-summary.ts';
import { stageIdOf, uuid } from './stage-id-of.ts';
import { exchanged, oidcLine, unreleased } from './trusted-exchange.ts';

// How the registry refuses a version that is staged or public already (the words of a staged one are a guess; the group of the first second start shows them).
const takenVersion =
  /\balready (?:staged|published|exists?)\b|previously published|cannot publish over/i;
const newPackageAdvice =
  'a package with no released version cannot have a trusted publisher before its first publish: that publish needs the token (NODE_AUTH_TOKEN), and a trusted publisher on npmjs.com comes after it';
const tokenDetail = 'through NODE_AUTH_TOKEN; the trusted exchange failed';

// Verbose, because only its lines tell which way npm authenticated (see maskSecrets for what is kept out of the log).
const stageFlags = [
  '--provenance',
  '--access',
  'public',
  '--tag',
  'latest',
  '--loglevel=verbose',
] as const;

/** The version and the package names for the summary of a stopped run, whatever can still be read. */
function stoppedContext(root: string): {
  readonly version: string;
  readonly mode: 'staged' | 'trusted';
  readonly names: readonly string[];
} {
  let version = '';
  try {
    const manifest = JSON.parse(
      readFileSync(join(root, '.release-please-manifest.json'), 'utf8'),
    ) as { readonly '.'?: string };
    version = manifest['.'] ?? '';
  } catch {
    // The summary then has no version.
  }
  let names: readonly string[] = [];
  try {
    names = publishOrder(root).map((entry) => entry.name);
  } catch {
    // A broken workspace: the message says why, no package list.
  }
  // biome-ignore lint/style/noProcessEnv: the command-line entry reads the mode from the environment
  const mode = (process.env.NODE_AUTH_TOKEN ?? '') === '' ? 'trusted' : 'staged';
  return { version, mode, names };
}

if (import.meta.main) {
  // biome-ignore lint/style/noProcessEnv: the command-line entry hands the environment to the library functions
  const env = process.env;
  const root = fileURLToPath(new URL('..', import.meta.url));
  process.exitCode = await main(process.argv.slice(2), root, env, execRun(env));
}

/** The command line: prints the rows and the summary, and returns the exit code (2 for a bad call, 1 for a stopped run or a row that did not end well). */
export async function main(
  argv: readonly string[],
  root: string,
  env: PublishOptions['env'],
  run: ProcessRun,
): Promise<number> {
  const at = argv.indexOf('--tarballs');
  const tarballs = at === -1 ? undefined : argv[at + 1];
  const dryRun = argv.includes('--dry-run');
  const real = argv.includes('--publish');
  if (tarballs === undefined || dryRun === real || argv.length !== 3) {
    process.stderr.write(
      'Usage: node scripts/publish-packages.ts --tarballs <dir> (--dry-run | --publish)\n',
    );
    return 2;
  }
  let rows: readonly PublishRow[];
  try {
    rows = await publishPackages({
      root,
      tarballs,
      dryRun,
      env,
      run,
      write: (text) => process.stdout.write(text),
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    process.stderr.write(`${message}\n`);
    if (env.GITHUB_STEP_SUMMARY !== undefined && env.GITHUB_STEP_SUMMARY !== '') {
      appendFileSync(
        env.GITHUB_STEP_SUMMARY,
        `${stoppedSummary({ ...stoppedContext(root), dryRun, message })}\n`,
      );
    }
    return 1;
  }
  const version = rows[0]?.version ?? '';
  const directories = new Map(publishOrder(root).map((entry) => [entry.name, entry.directory]));
  for (const row of rows) {
    const manifestPath = join(root, 'packages', directories.get(row.name) ?? '', 'package.json');
    const license = (JSON.parse(readFileSync(manifestPath, 'utf8')) as { license?: string })
      .license;
    process.stdout.write(
      `${row.name}@${row.version}  engines node >=26  licence ${license ?? 'none'}  provenance on  ${row.outcome}${row.stageId === undefined ? '' : ` ${row.stageId}`}\n`,
    );
  }
  const summary = releaseSummary({
    version,
    mode: (env.NODE_AUTH_TOKEN ?? '') === '' ? 'trusted' : 'staged',
    dryRun,
    rows,
    routeChecked: env.GITHUB_ACTIONS === 'true',
  });
  process.stdout.write(`\n${summary}`);
  if (env.GITHUB_STEP_SUMMARY !== undefined && env.GITHUB_STEP_SUMMARY !== '') {
    appendFileSync(env.GITHUB_STEP_SUMMARY, `${summary}\n`);
  }
  return exitCodeOf(rows);
}

/**
 * All of the version or none. Checks every tarball and dry-runs every stage first, then stages in
 * dependency order, stopping at the first failure. Returns one row per package of `publishOrder(root)`;
 * throws before any npm call that writes when a real run is refused, a tarball has problems or a dry
 * run fails.
 */
export async function publishPackages(options: PublishOptions): Promise<readonly PublishRow[]> {
  const { root, tarballs, dryRun, env, run, write } = options;
  // The only place npm runs: whatever it prints is masked before anything else reads it.
  const npm = async (args: readonly string[]): Promise<{ code: number; output: string }> => {
    const result = await run('npm', args);
    return { code: result.code, output: maskSecrets(result.output, env) };
  };
  // npm's whole answer in one log group; every line behind '| ', so that none can start a workflow command.
  const show = (title: string, output: string): void => {
    const lines = output
      .trimEnd()
      .split('\n')
      .map((line) => `| ${line}`);
    write(`::group::npm output: ${title}\n${lines.join('\n')}\n::endgroup::\n`);
  };
  const packages = publishOrder(root);
  const manifest = JSON.parse(
    readFileSync(join(root, '.release-please-manifest.json'), 'utf8'),
  ) as {
    readonly '.'?: string;
  };
  const version = manifest['.'];
  if (version === undefined) throw new Error('.release-please-manifest.json has no "." version');
  const mismatched = packages.filter((entry) => entry.version !== version);
  if (mismatched.length > 0) {
    throw new Error(
      `package versions differ from ${version}: ${mismatched.map((entry) => `${entry.name}@${entry.version}`).join(', ')}`,
    );
  }
  const staged = (env.NODE_AUTH_TOKEN ?? '') !== '';

  if (!dryRun) {
    const tags = await run('git', ['tag', '--points-at', 'HEAD']);
    const npmVersion = await npm(['--version']);
    const refusal = publishRefusal({
      repository: env.GITHUB_REPOSITORY,
      ref: env.GITHUB_REF,
      version,
      tagAtCommit: tags.output.split('\n').some((line) => line.trim() === `v${version}`),
      npmVersion: npmVersion.code === 0 ? npmVersion.output.trim() : '',
    });
    if (refusal !== undefined) throw new Error(refusal);
  }

  const problems = await checkTarballs(run, tarballs, packages, version);
  if (problems.length > 0)
    throw new Error(`the tarballs are not fit to stage:\n${problems.join('\n')}`);

  const isPublic = async (name: string): Promise<boolean> => {
    const view = await npm(['view', `${name}@${version}`, 'version', '--json']);
    return view.code === 0 && view.output.includes(version);
  };
  // The registry's own listing of staged versions; only a token can read it.
  const listed = async (name: string): Promise<PublishRow | undefined> => {
    if (!staged) return undefined;
    const list = await npm(['stage', 'list', name, '--json']);
    if (list.code !== 0 || !list.output.includes(`"${version}"`)) return undefined;
    const stageId = stageIdOf(list.output, version);
    return {
      name,
      version,
      outcome: 'already staged',
      ...(stageId === undefined ? {} : { stageId }),
    };
  };
  const rows = new Map<string, PublishRow>();
  for (const entry of packages) {
    if (await isPublic(entry.name)) {
      rows.set(entry.name, { name: entry.name, version, outcome: 'already published' });
      continue;
    }
    const row = await listed(entry.name);
    if (row !== undefined) rows.set(entry.name, row);
  }

  const pending = packages.filter((entry) => !rows.has(entry.name));
  // Without a token the job must authenticate through the trusted exchange; a dry run shows whether it will.
  const notes = new Map<string, string>();
  for (const entry of pending) {
    const check = await npm([
      'stage',
      'publish',
      join(tarballs, entry.tarball),
      '--dry-run',
      ...stageFlags,
    ]);
    if (check.code !== 0) {
      show(`${entry.name} dry run`, check.output);
      throw new Error(
        `the dry run of ${entry.name}@${version} failed: ${failureLine(check.output)}`,
      );
    }
    if (staged) {
      if (!exchanged(check.output)) notes.set(entry.name, tokenDetail);
      continue;
    }
    if (env.GITHUB_ACTIONS !== 'true' || exchanged(check.output)) continue;
    // A package with no released version has no trusted publisher before its first publish; main between releases only warns.
    const fresh = unreleased((await npm(['view', entry.name, 'versions', '--json'])).output);
    if (fresh && dryRun && env.GITHUB_REF === 'refs/heads/main') {
      notes.set(entry.name, `warning: no trusted exchange; ${newPackageAdvice}`);
      continue;
    }
    show(`${entry.name} dry run`, check.output);
    throw new Error(
      `the dry run of ${entry.name}@${version} failed: no trusted exchange${fresh ? ` (${newPackageAdvice})` : ''}: ${oidcLine(check.output)}`,
    );
  }
  if (dryRun) {
    return packages.map((entry) => {
      const note = notes.get(entry.name);
      return (
        rows.get(entry.name) ?? {
          name: entry.name,
          version,
          outcome: 'dry run',
          ...(note === undefined ? {} : { detail: note }),
        }
      );
    });
  }

  let stopped = false;
  for (const entry of pending) {
    if (stopped) {
      rows.set(entry.name, { name: entry.name, version, outcome: 'not attempted' });
      continue;
    }
    const result = await npm(['stage', 'publish', join(tarballs, entry.tarball), ...stageFlags]);
    show(entry.name, result.output);
    if (result.code === 0) {
      let stageId = result.output.match(uuid)?.[0];
      if (stageId === undefined && staged) {
        const list = await npm(['stage', 'list', entry.name, '--json']);
        stageId = stageIdOf(list.output, version);
      }
      // Staged, but another way than the one asked for: it must never pass as the trusted route.
      const detail = exchanged(result.output)
        ? undefined
        : staged
          ? tokenDetail
          : `not through the trusted exchange: ${oidcLine(result.output)}`;
      stopped = detail !== undefined && !staged;
      rows.set(entry.name, {
        name: entry.name,
        version,
        outcome: stopped ? 'failed' : 'staged',
        ...(detail === undefined ? {} : { detail }),
        ...(stageId === undefined ? {} : { stageId }),
      });
    } else {
      // Only npm's error lines decide: the verbose lines around them say "staged" and "exist" for other reasons.
      const reason = failureLine(result.output);
      if (!takenVersion.test(reason)) {
        rows.set(entry.name, { name: entry.name, version, outcome: 'failed', detail: reason });
        stopped = true;
        continue;
      }
      // A public read or the registry's listing confirms the refusal; its words alone do not, and the run then ends with exit 1.
      const detail = `seen from the registry's refusal: ${reason}`;
      rows.set(
        entry.name,
        (await isPublic(entry.name))
          ? { name: entry.name, version, outcome: 'already published', detail }
          : ((await listed(entry.name)) ?? {
              name: entry.name,
              version,
              outcome: 'refused as staged',
              detail,
            }),
      );
    }
  }
  return packages.map(
    (entry) =>
      rows.get(entry.name) ?? { name: entry.name, version, outcome: 'not attempted' as const },
  );
}
