import { configStartRow } from '../dsl/config-start-row.ts';
import { errors } from '../errors/errors.ts';
import type { Hlc } from '../events/hlc.ts';
import { createEntityRepository } from '../repositories/entity-repository.ts';
import { changedOpsOf } from './changed-ops-of.ts';
import { type CheckWrittenItemsInput, checkWrittenItems } from './check-written-items.ts';
import { createdValues } from './created-values.ts';
import type { EvolvingEvent } from './evolving-event.ts';
import { genericEvolve } from './generic-evolve.ts';

/** What the notice check of a `config.set` runs with: the read-only unit of the tenant, and the set. */
interface CheckConfigNoticeInput extends Omit<CheckWrittenItemsInput, 'written'> {
  /** The members the set names, sorted: the notice row's `fields` after it. */
  readonly fields: readonly string[];
  /** The time the row the set leaves is stamped with. */
  readonly now: Temporal.Instant;
}

/**
 * The item check of a `config.set` before its values are stored (G10). It loads the tenant's notice
 * row, builds the row the set leaves as the notice unit writes it (the drafts of config-set.ts and
 * the generic evolve), and judges it as `checkWrittenItems` judges it there: a change of the stored
 * row or, while none is stored, of the start row. A refusal is `forbidden`, so the values are not
 * stored. An action mounted on no entity has no row to judge, as in `checkWrittenItems`.
 */
export async function checkConfigNotice(input: CheckConfigNoticeInput): Promise<void> {
  const { unit, registry, action, scope } = input;
  if (action.entity === undefined) return;
  const entry = registry.entities.get(action.entity);
  if (entry === undefined || scope.level !== 'tenant') {
    throw errors.internal(`"${action.ref}" judges the notice row of its module in a tenant.`);
  }
  const id = scope.tenantId;
  const found = await createEntityRepository(unit, entry).find({
    where: { op: 'eq', field: 'id', value: id },
    page: { first: 1 },
  });
  const loaded = found.rows[0];
  const { id: _id, ...start } = configStartRow(id);
  const event = (name: string, data: unknown): EvolvingEvent => ({
    id,
    name,
    data,
    recordedAt: input.now,
    hlc: '' as Hlc,
    hash: null,
  });
  const made =
    loaded ??
    genericEvolve(entry, undefined, event('created', { values: createdValues(entry, start).full }));
  const patch = { fields: input.fields, revision: Number(made.revision) + 1 };
  const row = genericEvolve(entry, made, event('changed', changedOpsOf(entry, made, patch).full));
  await checkWrittenItems({
    ...input,
    written: [
      {
        entry,
        id,
        created: loaded === undefined,
        loaded,
        loadedVersion: Number(loaded?.version ?? 0),
        row,
        events: [],
        opened: [],
        images: [],
      },
    ],
  });
}
