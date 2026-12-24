import { checkItem } from '../authorization/check-item.ts';
import { compilePlan } from '../authorization/compile-plan.ts';
import { createRowMatcher } from '../authorization/create-row-matcher.ts';
import { forbiddenError } from '../authorization/forbidden-error.ts';
import { itemAction } from '../authorization/item-action.ts';
import type { NormalizedRule } from '../authorization/normalized-rule.ts';
import { configStartRow } from '../dsl/config-start-row.ts';
import type { FlagSnapshot } from '../flags/flag-snapshot.ts';
import { principalContextOf } from '../interpreter/principal-context-of.ts';
import type { Principal } from '../principals/principal.ts';
import type { ActionEntry } from '../registry/action-entry.ts';
import type { Registry } from '../registry/registry.ts';
import type { Scope } from '../storage/scope.ts';
import type { StorageRow } from '../storage/storage-row.ts';
import type { Unit } from '../storage/unit.ts';
import { encodeEventValue } from './encode-event-value.ts';
import type { WrittenRow } from './written-row.ts';

/** The operation a row of a batch `set` was written by: its last event names it. */
function operationOfWritten(item: WrittenRow): 'create' | 'update' | 'archive' | 'restore' {
  if (item.created) return 'create';
  const last = item.events.at(-1)?.name;
  return last === 'archived' ? 'archive' : last === 'restored' ? 'restore' : 'update';
}

/**
 * The row a written row is judged from: the row the command loaded, none for a row it created. A
 * `config.set` changes the tenant's notice row even when it creates it (G10): it is judged from
 * the start row then.
 */
function preImageOf(action: ActionEntry, item: WrittenRow): StorageRow | undefined {
  if (item.loaded !== undefined || action.generated !== 'configSet') return item.loaded;
  return configStartRow(item.id);
}

function changedFields(
  names: readonly string[],
  before: StorageRow,
  after: StorageRow,
): readonly string[] {
  return names.filter(
    (name) =>
      JSON.stringify(encodeEventValue(before[name]) ?? null) !==
      JSON.stringify(encodeEventValue(after[name]) ?? null),
  );
}

/** What the item check of a command's writes runs with. */
export interface CheckWrittenItemsInput {
  readonly unit: Unit;
  readonly registry: Registry;
  readonly rules: readonly NormalizedRule[];
  readonly action: ActionEntry;
  readonly principal: Principal;
  readonly scope: Scope;
  readonly written: readonly WrittenRow[];
  /** The invocation's flag snapshot; absent: declared defaults. */
  readonly flags?: FlagSnapshot | undefined;
  /** The transport the gate judged the call under (`gateTransportOf`): it selects the rules bound to transports. `null`: unknown, where every deny that lists transports applies. */
  readonly transport: string | null;
  /** The call's input as the gate saw it, for the `when` of the rules; absent: no call input is known. */
  readonly input?: unknown;
  /** The input of each item of a generated `set`, by row id: its row is judged under it, not `input`. */
  readonly itemInputs?: ReadonlyMap<string, unknown>;
}

/**
 * The item check of section 8.4 on the post-images of the command's own entity: each row by what
 * happened to it, whatever the command's own operation: a created row against the rules of a
 * create with the fields that differ from the entity's start row (each declared default, else
 * null), a changed row against the rules of a change with its pre-image and its changed fields;
 * the notice row of a `config.set` is always a changed row. It runs after
 * the state is written, so a rule over a relation sees the new rows, and a refusal (`forbidden`)
 * fails the unit and rolls the writes back. Commands that are not mounted on an entity have no row
 * conditions to check; rows of other entities were written under the module's own authority.
 */
export async function checkWrittenItems(input: CheckWrittenItemsInput): Promise<void> {
  const { action } = input;
  const ref = action.entity;
  if (ref === undefined) return;
  const own = input.written.filter((item) => item.entry.ref === ref);
  if (own.length === 0) return;
  const entry = own[0]?.entry;
  if (entry === undefined) return;
  const context = principalContextOf(input.registry, input.principal, input.scope, input.flags);
  const planOf = (item: WrittenRow, operation: 'create' | 'transition') =>
    compilePlan({
      rules: input.rules,
      action: action.generated === 'set' ? itemAction(action, operationOfWritten(item)) : action,
      entity: entry.descriptor,
      context,
      transport: input.transport,
      input: input.itemInputs?.get(item.id) ?? input.input,
      operation,
    });
  const names = Object.keys(entry.descriptor.fields);
  // A created row sets the fields that differ from the start row: each declared default, else null.
  const start: StorageRow = { ...entry.behaviour?.defaults };
  for (const item of own) {
    const pre = preImageOf(action, item);
    const plan = planOf(item, pre === undefined ? 'create' : 'transition');
    const clauses = [...plan.allows, ...plan.denies, ...plan.fieldDenies];
    const conditions = clauses.flatMap((clause) =>
      clause.check === null ? [clause.where] : [clause.where, clause.check],
    );
    const rows = pre === undefined ? [item.row] : [pre, item.row];
    const matcher = await createRowMatcher(conditions, rows, {
      entity: entry.descriptor,
      answerer: async (related, node, ids) => {
        const target = input.registry.entities.get(related);
        return target === undefined
          ? new Set<string>()
          : input.unit.rows.matching(target.descriptor, ids, node);
      },
    });
    const verdict = checkItem(plan, {
      ...(pre === undefined ? {} : { pre }),
      post: item.row,
      matchers: { pre: matcher, post: matcher },
      changed: changedFields(names, pre ?? start, item.row),
    });
    if (!verdict.allowed) {
      throw forbiddenError({
        rules: verdict.rules,
        reason: verdict.reason,
        action: action.ref,
      });
    }
  }
}
