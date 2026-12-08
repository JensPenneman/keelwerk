import type { Carrier, RuleEntry } from '@keelwerk/core';
import type { conformanceApp } from '../../../src/fixtures/index.ts';
import { testCarrier } from '../../../src/harness/test-carrier.ts';
import type { TestRuntime } from '../../../src/harness/test-runtime.ts';

type Conformance = typeof conformanceApp;
type Runtime = TestRuntime<Conformance, 'acme'>;

/** A deny for every user, bound to one transport; `where` makes it a row-level deny. */
export function denyOver(
  transport: string,
  where?: RuleEntry['where'],
  actions: readonly string[] = ['*'],
): RuleEntry {
  return {
    id: `loans.noUserOver.${transport}`,
    module: 'loans',
    effect: 'deny',
    principal: 'user',
    subject: { transports: [transport] },
    actions,
    ...(where === undefined ? {} : { where }),
    reason: `Not over ${transport}.`,
    disabled: false,
  };
}

/** The same registry with `rule` added to the rules of the app. */
export function withRule<A extends { readonly registry: Conformance['registry'] }>(
  app: A,
  rule: RuleEntry,
): A {
  return {
    ...app,
    registry: { ...app.registry, rules: new Map([...app.registry.rules, [rule.id, rule]]) },
  };
}

export const bea = { subject: 'bea', roles: [], claims: {} };
export const carol = { subject: 'carol', roles: [], claims: {} };

export function callerOf(runtime: Pick<Runtime, 'invoker' | 'tenants'>) {
  return (action: string, input: unknown, as: typeof bea, transport: string, commandId?: string) =>
    runtime.invoker.invoke<unknown, never>({
      action,
      input,
      carrier: { ...testCarrier(runtime.tenants.acme, as), transport } satisfies Carrier,
      requestId: crypto.randomUUID(),
      ...(commandId === undefined ? {} : { commandId }),
      signal: new AbortController().signal,
    });
}

export async function unwrapped<T>(outcome: Promise<unknown>): Promise<T> {
  const answered = (await outcome) as { ok: boolean; value?: unknown; error?: unknown };
  if (!answered.ok) throw new Error(JSON.stringify(answered.error));
  return answered.value as T;
}

export const started: { stop(): Promise<void> }[] = [];
