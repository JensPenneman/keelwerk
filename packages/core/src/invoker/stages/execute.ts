import { KeelwerkError } from '../../errors/keelwerk-error.ts';
import type { FlagSnapshot } from '../../flags/flag-snapshot.ts';
import { runGeneratedRead } from '../../generated-actions/run-generated-read.ts';
import { runRead } from '../../interpreter/run-read.ts';
import type { Logger } from '../../observability/logger.ts';
import type { Span } from '../../observability/span.ts';
import type { ActionEntry } from '../../registry/action-entry.ts';
import type { Scope } from '../../storage/scope.ts';
import { stateTokenEncoder } from '../../tokens/state-token-encoder.ts';
import { stateTokenSealing } from '../../tokens/state-token-sealing.ts';
import type { CommandResult } from '../command-runner.ts';
import { gateTransportOf } from '../gate-transport-of.ts';
import type { Invocation } from '../invocation.ts';
import type { InvocationSession } from '../invocation-session.ts';
import type { InvokerEnv } from '../invoker-env.ts';
import { moduleConfigOf } from '../module-config-of.ts';
import { requestInfoOf } from '../request-info-of.ts';
import type { SessionDetails } from '../session-details.ts';
import { storeTenantConfig } from './store-tenant-config.ts';
import { targetOf } from './target-of.ts';
import { withDeadline } from './with-deadline.ts';

function epochOf(epochOf: InvokerEnv['options']['epochOf'], scope: Scope): number {
  return epochOf === undefined ? 0 : epochOf(scope);
}

/** What the execute stage runs. */
export interface ExecuteInput {
  readonly action: ActionEntry;
  /** The validated, translated input. */
  readonly value: unknown;
  readonly invocation: Invocation<unknown>;
  readonly session: InvocationSession;
  readonly details: SessionDetails;
  readonly span: Span;
  readonly log: Logger;
  /** The invocation's flag snapshot; absent: declared defaults. */
  readonly flags?: FlagSnapshot | undefined;
}

/** What the execute stage answered, and the scope it ran in (a backend action of a tenant session runs in the backend's). */
export interface Executed extends CommandResult {
  readonly scope: Scope;
}

/**
 * `execute` (section 9.2). A query is driven by `runRead` in a read-only unit of the action's
 * scope, and a client disconnect or the deadline aborts the signal `runRead` receives, which ends
 * the read-only unit. A command goes to the write path the runtime wires
 * in; a disconnect never reaches it, only its timeout does (section 16.4.11). Both fail with
 * `unavailable` `core.timeout` past the action's `timeoutMs`.
 */
export async function execute(env: InvokerEnv, input: ExecuteInput): Promise<Executed> {
  const { action, invocation, session, details } = input;
  const target = targetOf(action, details);
  if (action.kind === 'command') {
    const commands = env.options.commands;
    if (commands === undefined) {
      throw new KeelwerkError({
        kind: 'not_implemented',
        code: 'core.not_implemented',
        message: `"${action.ref}" is a command, and this release has no write path wired.`,
      });
    }
    const { registry, configShapes } = env.appOf(details.resolved.app);
    const { options } = env;
    const { capabilities } = target.handle;
    const backendNamespace = (details.resolved.backendTarget ?? target).namespace;
    const stored =
      action.generated === 'configSet'
        ? await storeTenantConfig(env, {
            action,
            value: input.value,
            invocation,
            session,
            target,
            shape: configShapes?.get(action.module),
            registry,
            flags: input.flags,
          })
        : undefined;
    const result = await withDeadline(
      (signal) =>
        commands({
          action,
          input: input.value,
          invocation,
          session,
          target,
          signal,
          registry,
          rules: env.rulesOf(registry),
          flags: input.flags,
          request: requestInfoOf(invocation),
          config: moduleConfigOf(configShapes, details.resolved.backendConfig),
          clock: options.clock,
          keys: options.keys,
          compute: options.compute,
          log: input.log,
          span: input.span,
          build: options.build ?? { id: 'development', revision: 1 },
          namespaceOf: (scope) => (scope.level === 'backend' ? backendNamespace : target.namespace),
          epoch: epochOf(options.epochOf, target.scope),
          ...(env.bootNonce === undefined ? {} : { bootNonce: env.bootNonce }),
          ...(options.epochOf === undefined ? {} : { epochOf: options.epochOf }),
          ...(capabilities === undefined
            ? {}
            : { concurrentUnits: capabilities.processes !== 'single' }),
          ...(options.quotas === undefined ? {} : { quotas: options.quotas }),
          ...(stored === undefined
            ? {}
            : {
                configStored: true,
                fingerprintMask: stored.fingerprintMask,
                ...(stored.replayOnly ? { replayOnly: true } : {}),
              }),
        }),
      { command: true, ...(action.timeoutMs === undefined ? {} : { timeoutMs: action.timeoutMs }) },
    );
    return { ...result, scope: target.scope };
  }
  if (action.kind !== 'query') {
    throw new KeelwerkError({
      kind: 'unavailable',
      code: 'core.live_unavailable',
      message: 'Live updates are not available in this release.',
    });
  }
  const transport = gateTransportOf(invocation.carrier);
  const { registry, configShapes } = env.appOf(details.resolved.app);
  const { options } = env;
  const { capabilities } = target.handle;
  const backendNamespace = (details.resolved.backendTarget ?? target).namespace;
  const rules = env.rulesOf(registry);
  const epoch = epochOf(options.epochOf, target.scope);
  const output = await withDeadline(
    async (signal) => {
      if (action.generated !== undefined) {
        return runGeneratedRead({
          signal,
          registry,
          adapter: target.handle.adapter,
          namespace: target.namespace,
          scope: target.scope,
          keys: options.keys,
          action,
          input: input.value,
          principal: session.principal,
          config: moduleConfigOf(configShapes, details.resolved.backendConfig),
          rules,
          epoch,
          ...(options.epochOf === undefined ? {} : { epochOf: options.epochOf }),
          flags: input.flags,
          transport,
        });
      }
      const sealing = await stateTokenSealing(options.keys, target.scope);
      const result = await runRead({
        signal,
        registry,
        adapter: target.handle.adapter,
        namespace: target.namespace,
        scope: target.scope,
        action: action.ref,
        input: input.value,
        principal: session.principal,
        request: requestInfoOf(invocation),
        config: moduleConfigOf(configShapes, details.resolved.backendConfig),
        clock: options.clock,
        keys: options.keys,
        compute: options.compute,
        log: input.log,
        trace: input.span,
        rules,
        flags: input.flags,
        transport,
        queryState: stateTokenEncoder({
          registry,
          rules,
          principal: session.principal,
          epoch,
          epochOf: options.epochOf,
          ...sealing,
          flags: input.flags,
          transport,
        }),
        namespaceOf: (scope) => (scope.level === 'backend' ? backendNamespace : target.namespace),
        ...(capabilities === undefined
          ? {}
          : { concurrentUnits: capabilities.processes !== 'single' }),
      });
      return result.output;
    },
    {
      clientSignal: invocation.signal,
      ...(action.timeoutMs === undefined ? {} : { timeoutMs: action.timeoutMs }),
    },
  );
  return { output, scope: target.scope };
}
