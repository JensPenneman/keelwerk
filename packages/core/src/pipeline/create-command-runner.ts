import { type HybridClock, hybridClock } from '../clock/hybrid-clock.ts';
import { acceptAsyncCommand } from '../effects/accept-async-command.ts';
import { errors } from '../errors/errors.ts';
import { checkCallerCommandId } from '../ids/check-caller-command-id.ts';
import { isOpaqueId } from '../ids/is-opaque-id.ts';
import type { CommandRunner } from '../invoker/command-runner.ts';
import { gateTransportOf } from '../invoker/gate-transport-of.ts';
import { admitPrepare } from '../quotas/admit-prepare.ts';
import { commandReceiptId } from '../write-path/command-receipt-id.ts';
import { defaultNodeId } from '../write-path/default-node-id.ts';
import type { EntityBehaviours } from '../write-path/entity-behaviours.ts';
import { isRecordedFailure } from '../write-path/is-recorded-failure.ts';
import { receiptScopeId } from '../write-path/receipt-scope-id.ts';
import { recordFailedReceipt } from '../write-path/record-failed-receipt.ts';
import { registryBehaviours } from '../write-path/registry-behaviours.ts';
import type { RunCommandInput } from '../write-path/run-command-input.ts';
import { runCommand } from './run-command.ts';

/** What the runtime wires the write path with. */
export interface CommandRunnerOptions {
  /** The deployment id, the scope id of deployment-scope receipts (S-69); part of an accepted command's `receiptId`. */
  readonly deploymentId: string;
  /** Overrides the entity behaviour; default: what the registry records on each `EntityEntry` (F-10 change note, WP-43). */
  readonly behaviours?: (app: string) => EntityBehaviours;
  /** The process's clock node id (section 14.5.3). */
  readonly nodeId?: string;
  /** The process clock (section 14.5.3); default: one clock for this runner, with `nodeId`. */
  readonly hybridClock?: HybridClock;
  /** The outbound policy of the inline executors (12.3); default: none allowlisted. */
  readonly egress?: RunCommandInput['egress'];
  readonly retry?: RunCommandInput['retry'];
  readonly replace?: RunCommandInput['replace'];
}

/**
 * The `CommandRunner` the invoker's execute stage calls for a command (`InvokerOptions.commands`):
 * it maps what the stage hands over to `runCommand`, or, for an asynchronous command (an `async`
 * one, or an `either` one the caller prefers to run asynchronously), to `acceptAsyncCommand`. A command with `prepare` is first admitted
 * against the storage limits (`admitPrepare`). A host that runs commands
 * with `prepare` through it must enforce the action's `timeoutMs` through the run's `signal`, as the
 * invoker's execute stage does with `withDeadline`: see `runCommand`.
 */
export function createCommandRunner(options: CommandRunnerOptions): CommandRunner {
  const processClock = options.hybridClock ?? hybridClock(options.nodeId ?? defaultNodeId);
  return async (run) => {
    const { invocation } = run;
    const job = invocation.carrier.job;
    // Before any receipt is written, so a refused id is never recorded or claimed.
    if (job === undefined) {
      checkCallerCommandId(invocation.commandId);
      const clientId = invocation.sync?.clientId;
      if (clientId !== undefined && !isOpaqueId(clientId)) {
        throw errors.validation('A client id is a UUID of version 4 or 7, or a ULID.', {
          issues: [
            {
              path: ['clientId'],
              message: 'A client id is a UUID of version 4 or 7, or a ULID.',
            },
          ],
        });
      }
    }
    // Refreshes the quota cache before the run. The store is read only when the cache was never
    // loaded or has aged out. Limits set with `core.quota.set` or in the backend configuration
    // apply to the commands that start after the cache has read them again: a feed wake starts
    // that read in the background, and a command that starts before the read ends may still see
    // the old limits; with the feed down or behind, the refresh period starts it.
    const quotas = await run.quotas?.fresh();
    const input: RunCommandInput = {
      registry: run.registry,
      adapter: run.target.handle.adapter,
      namespace: run.target.namespace,
      scope: run.target.scope,
      action: run.action,
      input: run.input,
      principal: run.session.principal,
      request: run.request,
      ...(run.config === undefined ? {} : { config: run.config }),
      clock: run.clock,
      keys: run.keys,
      compute: run.compute,
      log: run.log,
      trace: run.span,
      rules: run.rules,
      flags: run.flags,
      transport: gateTransportOf(invocation.carrier),
      apiVersion: run.session.apiVersion,
      build: run.build,
      behaviours: options.behaviours?.(run.session.app) ?? registryBehaviours(run.registry),
      correlationId: invocation.requestId,
      signal: job === undefined ? run.signal : AbortSignal.any([run.signal, job.signal]),
      ...(job === undefined ? {} : { job }),
      ...(invocation.commandId === undefined ? {} : { commandId: invocation.commandId }),
      ...(invocation.sync === undefined
        ? {}
        : { client: { id: invocation.sync.clientId, seq: invocation.sync.clientSeq } }),
      ...(invocation.traceparent === undefined ? {} : { traceparent: invocation.traceparent }),
      ...(run.epoch === undefined ? {} : { epoch: run.epoch }),
      ...(run.bootNonce === undefined ? {} : { bootNonce: run.bootNonce }),
      ...(run.epochOf === undefined ? {} : { epochOf: run.epochOf }),
      ...(run.concurrentUnits === undefined ? {} : { concurrentUnits: run.concurrentUnits }),
      ...(run.namespaceOf === undefined ? {} : { namespaceOf: run.namespaceOf }),
      ...(run.quotaChecked === true ? { quotaChecked: true } : {}),
      ...(run.configStored === true ? { configStored: true } : {}),
      ...(run.replayOnly === true ? { replayOnly: true } : {}),
      ...(run.fingerprintMask === undefined ? {} : { fingerprintMask: run.fingerprintMask }),
      ...(quotas === undefined ? {} : { quotas }),
      hybridClock: processClock,
      ...(options.egress === undefined ? {} : { egress: options.egress }),
      ...(options.retry === undefined ? {} : { retry: options.retry }),
      ...(options.replace === undefined ? {} : { replace: options.replace }),
    };
    const { execution } = run.action;
    const deferred =
      job === undefined &&
      (execution === 'async' || (execution === 'either' && invocation.prefer === 'async'));
    if (deferred) {
      return acceptAsyncCommand(input).then((result) =>
        result.receipt === undefined
          ? result
          : {
              ...result,
              receiptId: commandReceiptId(
                receiptScopeId(run.target.scope, options.deploymentId),
                result.receipt.commandId,
              ),
            },
      );
    }
    // Outside the catch below: a command refused before `prepare` leaves no receipt, not even a failed one.
    const admitted = await admitPrepare(input);
    return runCommand(admitted).catch(async (error: unknown) => {
      // A deterministic refusal after the unit rolled back is pinned to the command id (15.1.7); a
      // job's worker records its failure itself, in the unit that completes the job.
      if (job === undefined && invocation.commandId !== undefined && isRecordedFailure(error)) {
        await recordFailedReceipt(admitted, invocation.commandId, error).catch(() => undefined);
      }
      throw error;
    });
  };
}
