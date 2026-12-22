// The base commit that the layer guard's CI step (step 9, scripts/check-core-areas.ts --ratchet) compares
// against, chosen from the event that started the run. The workflow cannot run locally, so the choice is
// a function that a test drives with planted event data (scripts/test/core-layers-base.test.ts).
//
//   pull_request   the pull request's base commit (github.event.pull_request.base.sha)
//   push, tag      the event's before commit; when it is all zeros (a new branch or tag) the merge base with
//                  origin/main, except on main itself, where a first push has nothing to compare
//   anything else  refused: a base that cannot be resolved fails with its cause, it is never skipped
//
// As a command it prints the base on stdout and exits 0; a refusal prints its cause on stderr and exits 1.
import { execFileSync } from 'node:child_process';
import process from 'node:process';

interface BaseEvent {
  readonly event: string;
  readonly ref: string;
  /** github.event.before: empty on a pull request, all zeros on a first push. */
  readonly before: string;
  /** github.event.pull_request.base.sha. */
  readonly pullRequestBase: string;
}

const noCommit = /^0+$/;

/** The base commit for the event, or the cause that none can be had. `mergeBase` is asked only when needed. */
function coreLayersBase(
  { event, ref, before, pullRequestBase }: BaseEvent,
  mergeBase: () => string | undefined,
): { readonly base: string } | { readonly refusal: string } {
  if (event === 'pull_request')
    return pullRequestBase === ''
      ? { refusal: 'The pull request event has no base commit: nothing to compare' }
      : { base: pullRequestBase };
  if (event !== 'push')
    return { refusal: `The ${event || 'unknown'} event has no base for the core layers` };
  if (before === '') return { refusal: "The push has no 'before' commit: nothing to compare" };
  if (!noCommit.test(before)) return { base: before };
  if (ref === 'refs/heads/main')
    return { refusal: 'First push to main has no commit before it: nothing compared' };
  const found = mergeBase();
  return found === undefined || found === ''
    ? { refusal: `The new ${ref} has no merge base with origin/main: nothing to compare` }
    : { base: found };
}

function gitMergeBase(): string | undefined {
  try {
    return execFileSync('git', ['merge-base', 'HEAD', 'origin/main'], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    return undefined;
  }
}

if (import.meta.main) {
  /* biome-ignore lint/style/noProcessEnv: the command-line entry reads the event from the workflow's environment */
  const env = process.env;
  const answer = coreLayersBase(
    {
      event: env.EVENT ?? '',
      ref: env.BRANCH ?? '',
      before: env.BEFORE ?? '',
      pullRequestBase: env.PR_BASE ?? '',
    },
    gitMergeBase,
  );
  if ('base' in answer) process.stdout.write(`${answer.base}\n`);
  else {
    process.stderr.write(`::error::${answer.refusal}\n`);
    process.exitCode = 1;
  }
}

export { coreLayersBase };
