import type { NormalizedRule } from '../authorization/normalized-rule.ts';
import { buildSnapshot } from '../flags/build-snapshot.ts';
import { closedGateRefusal } from '../flags/closed-gate-refusal.ts';
import type { FlagSnapshot } from '../flags/flag-snapshot.ts';
import type { Logger } from '../observability/logger.ts';
import type { Principal } from '../principals/principal.ts';
import type { ActionEntry } from '../registry/action-entry.ts';
import type { Registry } from '../registry/registry.ts';
import type { InvocationSession } from './invocation-session.ts';
import type { InvokerEnv } from './invoker-env.ts';
import { authorize } from './stages/authorize.ts';

/**
 * The subscription's own gate decided again over a fresh session (16.3.4): its flag snapshot, the
 * kill switches of `admit` (20.6) and its rules, with the principal and flags the stream runs under
 * from now on. A refusal is thrown; the caller keeps the principal and flags it had.
 */
export async function regateSubscription(
  env: InvokerEnv,
  input: {
    readonly registry: Registry;
    readonly rules: readonly NormalizedRule[];
    readonly action: ActionEntry;
    readonly clientId: string | null;
    readonly transport: string | null;
    readonly value: unknown;
    readonly log: Logger;
  },
  fresh: InvocationSession,
): Promise<{ readonly principal: Principal; readonly flags: FlagSnapshot }> {
  const flags = await buildSnapshot({
    registry: input.registry,
    action: input.action,
    scope: fresh.scope,
    principal: fresh.principal,
    clientId: input.clientId,
    providers: env.options.flagProviders ?? [],
    rules: input.rules,
    log: input.log,
    targeting: env.options.targeting,
    telemetry: env.flagTelemetry,
  });
  // A kill switch is a gate of `admit` (20.6): an open stream meets it again here, as a new subscriber meets it at admit.
  const suspended = closedGateRefusal(input.registry, input.action, flags, 'admit');
  if (suspended !== undefined) throw suspended;
  authorize({
    registry: input.registry,
    rules: input.rules,
    action: input.action,
    session: fresh,
    transport: input.transport,
    value: input.value,
    flags,
  });
  return { principal: fresh.principal, flags };
}
