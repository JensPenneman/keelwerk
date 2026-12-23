import { configStartRow } from '../dsl/config-start-row.ts';
import { errors } from '../errors/errors.ts';
import { camelFromKebab } from '../naming/camel-from-kebab.ts';
import type { Gen } from '../protocol/gen.ts';
import type { Scope } from '../storage/scope.ts';
import type { GeneratedHandlerFactory } from './generated-handler-factory.ts';

interface Row {
  readonly id: string;
  readonly revision: number;
}

interface Draftable {
  create(values: Readonly<Record<string, unknown>>): unknown;
  update(target: unknown, patch: Readonly<Record<string, unknown>>): unknown;
}

interface ConfigContext {
  readonly scope: Scope;
  readonly load: Readonly<
    Record<string, Readonly<Record<string, { byId(id: string): Gen<Row | undefined> }>>>
  >;
  readonly write: Readonly<Record<string, Readonly<Record<string, Draftable>>>>;
}

/**
 * The generated `config.set` (G10): the notice row of the tenant, one per tenant under the
 * tenant's own id. The first set creates it as its start row (`configStartRow`) and changes it at
 * once, a later set changes it; either way one `changed` event names the members and the
 * revision, never a value. The values are in the control store by then (the invoker's execute
 * stage).
 */
export const configSet: GeneratedHandlerFactory = (entry) =>
  function* set(input: { readonly values: Readonly<Record<string, unknown>> }, context: unknown) {
    const ctx = context as ConfigContext;
    if (ctx.scope.level !== 'tenant')
      throw errors.internal('a configuration is set in a tenant scope');
    const id = ctx.scope.tenantId;
    const fields = Object.keys(input.values).sort();
    const module = camelFromKebab(entry.module);
    const loads = ctx.load[module]?.[entry.name];
    const drafts = ctx.write[module]?.[entry.name];
    if (loads === undefined || drafts === undefined) {
      throw errors.internal(`"${entry.ref}" is not in the context of its module.`);
    }
    const row = yield* loads.byId(id);
    if (row !== undefined) {
      return {
        events: [drafts.update(row, { fields, revision: row.revision + 1 })],
        result: { fields },
      };
    }
    const start = configStartRow(id);
    return {
      events: [
        drafts.create(start),
        drafts.update(id, { fields, revision: Number(start.revision) + 1 }),
      ],
      result: { fields },
    };
  } as never;
