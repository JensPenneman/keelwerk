import { KeelwerkError } from '../errors/keelwerk-error.ts';
import { newUuidV7 } from '../ids/new-uuid-v7.ts';
import type { CommandResult } from '../invoker/command-runner.ts';
import { deriveScopeSecrets } from '../keys/derive-scope-secrets.ts';
import { ownedPrincipal } from '../principals/owned-principal.ts';
import { attemptCommand } from './attempt-command.ts';
import { commandDigests } from './command-digests.ts';
import { refuseGeneratedWrite } from './refuse-generated-write.ts';
import { retryUnit } from './retry-unit.ts';
import type { RunCommandInput } from './run-command-input.ts';
import { runPrepare } from './run-prepare.ts';

/** A generated `set` that names a state: two of them must not both commit on the same token (section 6.7). A command that declares its `isolation` opens its unit at that level instead. */
function carriesState(kind: string | undefined, input: unknown): boolean {
  if (kind !== 'set' || typeof input !== 'object' || input === null) return false;
  const state: unknown = Reflect.get(input, 'ifInState');
  return state !== undefined && state !== null;
}

/**
 * Runs a command below the pipeline (section 7.9.4, phases 2 to 7): `prepare` once outside any
 * unit (a read-only unit per load, and inline effects in none), then the read-write unit of the scope, repeated up to three times on a version conflict,
 * a serialization failure or a deadlock. The unit's first statement inserts the pending receipt; a
 * retry with the same command id and input answers the recorded outcome (`replayed`), another
 * input is `core.idempotency_mismatch`, and a command still running is `core.command_in_progress`.
 * One instant, taken when execution begins, is the clock of every attempt. An abort of
 * `signal` (the action's timeout) rolls the unit back and rejects with its reason. A host that runs
 * commands with `prepare` must enforce the action's `timeoutMs` through that signal, as the invoker's
 * execute stage does with `withDeadline` (`invoker/stages/execute.ts`): the bound of `answerInlineRow`
 * assumes that no run with `prepare` outlives `timeoutMs` plus `inlineGuardGraceMs`.
 */
export async function runCommand(given: RunCommandInput): Promise<CommandResult> {
  const input = { ...given, principal: ownedPrincipal(given.principal) };
  const { action } = input;
  if (action.kind !== 'command') {
    throw new KeelwerkError({
      kind: 'internal',
      code: 'core.request_not_allowed',
      message: `runCommand runs a command; "${action.ref}" is not one`,
      details: { request: action.ref, reason: 'not a command' },
    });
  }
  refuseGeneratedWrite(input);
  if (action.execution === 'async' && input.job === undefined) {
    throw new KeelwerkError({
      kind: 'not_implemented',
      code: 'core.not_implemented',
      message: `"${action.ref}" runs asynchronously, which this release does not do.`,
    });
  }
  input.signal?.throwIfAborted();
  const commandId = input.commandId ?? newUuidV7();
  const now = input.clock.now();
  const clock = { now: () => now };
  // Before the unit opens: a derivation inside it would open a second unit once the cache expired.
  const secrets = await deriveScopeSecrets(input.keys, input.scope);
  const run: RunCommandInput = {
    ...input,
    clock,
    jobKeySecret: secrets.jobKey,
    fingerprintKey: secrets.fingerprintKey,
    stateSealKey: secrets.stateTokenKey,
  };
  // Pure: the same two texts serve every retry of the unit, and no key is read or created.
  const digests = commandDigests({ ...run, fingerprintKey: secrets.fingerprintKey });
  const preparedRun = await runPrepare(run, input.input, {
    commandId,
    clock: input.clock,
    fingerprint: digests.fingerprint,
    legacyFingerprint: digests.legacyFingerprint,
  });
  const isolation =
    action.isolation ?? (carriesState(action.generated, input.input) ? 'serializable' : undefined);
  return retryUnit(
    () =>
      input.adapter.unit(
        input.namespace,
        input.scope,
        async (unit) =>
          attemptCommand(
            {
              run,
              commandId,
              ...digests,
              clock,
              prepared: preparedRun?.value,
              ...(preparedRun === undefined ? {} : { preparedRun }),
            },
            unit,
          ),
        {
          ...(input.signal === undefined ? {} : { signal: input.signal }),
          ...(isolation === undefined ? {} : { isolation }),
        },
      ),
    {
      ...input.retry,
      retryUnique: true,
      ...(input.signal === undefined ? {} : { signal: input.signal }),
    },
  );
}
