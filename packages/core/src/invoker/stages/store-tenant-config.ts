import { errors } from '../../errors/errors.ts';
import type { Shape } from '../../fields/shape.ts';
import { checkCallerCommandId } from '../../ids/check-caller-command-id.ts';
import type { ActionEntry } from '../../registry/action-entry.ts';
import { isUnexpiredReceipt } from '../../write-path/is-unexpired-receipt.ts';
import { maskInputMembers } from '../../write-path/mask-input-members.ts';
import type { Invocation } from '../invocation.ts';
import type { InvocationSession } from '../invocation-session.ts';
import type { InvokerEnv } from '../invoker-env.ts';
import type { ScopeTarget } from '../scope-target.ts';

/** What the configSet step hands the command: whether a live receipt answered it, and the mask of its digests. */
export interface StoredTenantConfig {
  /** A live receipt of the command id exists: nothing was stored, and the command must replay. */
  readonly replayOnly: boolean;
  /** Withholds the secret members of `values` from the receipt's digests. */
  readonly fingerprintMask: (input: unknown) => unknown;
}

/**
 * The first step of `<module>.config.set` (G10): checks the caller's command id, then stores the
 * values in the control store unless a live receipt of that id already answers the call (a
 * repeat finishes at the write path, never storing twice). The notice is written after it.
 */
export async function storeTenantConfig(
  env: InvokerEnv,
  call: {
    readonly action: ActionEntry;
    readonly value: unknown;
    readonly invocation: Invocation<unknown>;
    readonly session: InvocationSession;
    readonly target: ScopeTarget;
    /** The module's config shape (5.7). */
    readonly shape: Shape | undefined;
  },
): Promise<StoredTenantConfig> {
  const { action, invocation, session, target, shape } = call;
  const { tenantConfigs, clock } = env.options;
  const { scope } = target;
  if (tenantConfigs === undefined) {
    throw errors.unavailable('No control store holds tenant configuration in this process.');
  }
  if (shape === undefined || scope.level !== 'tenant') {
    throw errors.internal(
      `"${action.ref}" runs in a tenant scope over a module with a configuration.`,
    );
  }
  const { values } = call.value as { readonly values: Readonly<Record<string, unknown>> };
  const fingerprintMask = (input: unknown): unknown => ({
    ...(input as object),
    values: maskInputMembers(shape.fields, (input as { values: unknown }).values, 'credentials'),
  });
  const { commandId } = invocation;
  if (invocation.carrier.job === undefined) checkCallerCommandId(commandId);
  const receipt =
    commandId === undefined
      ? undefined
      : await target.handle.adapter.unit(
          target.namespace,
          scope,
          (unit) => unit.receipts.get(commandId),
          { readOnly: true },
        );
  if (receipt !== undefined && isUnexpiredReceipt(receipt, clock.now())) {
    return { replayOnly: true, fingerprintMask };
  }
  await tenantConfigs.put({
    backendId: scope.backendId,
    tenantId: scope.tenantId,
    module: action.module,
    shape,
    values,
    ...(commandId === undefined ? {} : { commandId }),
    provenance: {
      actor: session.principal,
      requestId: invocation.requestId,
      ...(commandId === undefined ? {} : { causationId: commandId }),
    },
  });
  return { replayOnly: false, fingerprintMask };
}
