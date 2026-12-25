import fc from 'fast-check';
import { expect, test } from 'vitest';
import { clientAnswer } from '../../test/authorization/client-ability.ts';
import {
  actionNames,
  noteId,
  noteOf,
  noteSpec,
  type RuleSpec,
  ruleOf,
  ruleSpec,
} from '../../test/authorization/export-cases.ts';
import { desk, newest, older } from '../../test/authorization/export-desk.ts';
import { context, entityAction, moduleAction } from '../../test/authorization/fixtures.ts';
import { changedFields } from '../api-versions/changed-fields.ts';
import type { EntityEntry } from '../registry/entity-entry.ts';
import { answerMe } from '../runtime/answer-me.ts';
import type { StorageRow } from '../storage/storage-row.ts';
import { toWire } from '../wire/to-wire.ts';
import type { AuthorizedAction } from './authorized-action.ts';
import { compilePlan } from './compile-plan.ts';
import { createRowMatcher } from './create-row-matcher.ts';
import { evaluateGate } from './evaluate-gate.ts';
import { forbiddenChanges } from './forbidden-changes.ts';
import { isAlways } from './is-always.ts';
import { maskRow } from './mask-row.ts';
import { normalizeRule } from './normalize-rule.ts';
import type { NormalizedRule } from './normalized-rule.ts';

const user = context();
const scope = { level: 'tenant', backendId: 'b1', tenantId: 't1' } as const;
const { descriptor } = desk.registry.entities.get('desk.note') as EntityEntry;

const options: Readonly<Record<string, Parameters<typeof entityAction>[1]>> = {
  get: { generated: 'get' },
  search: { kind: 'query' },
  create: { generated: 'create' },
  update: { generated: 'update' },
  archive: { generated: 'archive' },
  open: { instance: false },
};
const [get, ...others] = actionNames.map((name) =>
  entityAction(name, { entity: 'desk.note', ...options[name] }),
) as [AuthorizedAction, ...AuthorizedAction[]];
const publish = moduleAction('desk', 'publish');

/** The engine's own answers about one note: what the gate, the plan, the masks and the field lists let through. */
async function serverOf(rules: readonly NormalizedRule[], row: StorageRow, replied: boolean) {
  const planOf = async (action: AuthorizedAction) => {
    const plan = compilePlan({ rules, action, entity: descriptor, context: user });
    const clauses = [...plan.allows, ...plan.denies, ...plan.fieldDenies];
    const conditions = clauses.flatMap(({ where, check }) =>
      check === null ? [where] : [where, check],
    );
    const matches = await createRowMatcher([plan.where, ...conditions], [row], {
      entity: descriptor,
      answerer: async () => new Set(replied ? [noteId] : []),
    });
    return { plan, matches };
  };
  const admits = async (action: AuthorizedAction, field: string | undefined) => {
    if (!evaluateGate({ rules, action, context: user }).allowed) return false;
    if (action === publish) return true;
    const { plan, matches } = await planOf(action);
    // A deny whose check is every row meets a change by its where; any other check is the server's.
    const denied = plan.denies.some(
      ({ where, check }) => check !== null && isAlways(check) && matches(where, row),
    );
    if (denied || !matches(plan.where, row)) return false;
    if (field === undefined) return true;
    if (action.kind === 'query') {
      return !((maskRow(plan, row, matches).$masked ?? []) as string[]).includes(field);
    }
    const selecting = plan.allows.filter(({ where }) => matches(where, row));
    const images = { post: row, preMatches: matches, postMatches: matches };
    const change = action.name === 'create' ? images : { ...images, pre: row };
    return forbiddenChanges(plan, selecting, change, [field]).length === 0;
  };
  return {
    admits,
    /** The note as a client holds it: masked as a `get` masks it, in the wire form of the newest version. */
    shown: async () => {
      const { plan, matches } = await planOf(get);
      const { $masked, ...rest } = maskRow(plan, row, matches);
      const carried = toWire(desk.wire, { ...system, ...rest }) as Record<string, unknown>;
      return $masked === undefined ? carried : { ...carried, $masked };
    },
  };
}
const epoch = Temporal.Instant.from('2026-12-01T00:00:00Z');
const system = { version: 1, createdAt: epoch, updatedAt: epoch };

/** A note as the older version carries it: `title` is called `name`, and `count` is not there. */
function inOlder({ title, count: _count, ...rest }: Readonly<Record<string, unknown>>) {
  return title === undefined ? rest : { ...rest, name: title };
}

const everyone: RuleSpec = { effect: 'allow', over: 'note', actions: ['*'] };
const cases = fc.record({
  /** Whether a first rule allows every action, so that a deny alone decides. */
  open: fc.boolean(),
  rules: fc.array(ruleSpec, { minLength: 1, maxLength: 3 }),
  note: noteSpec,
  replied: fc.boolean(),
  version: fc.constantFrom(newest, older),
});

test('a client that reads the exported rules is never told more than the engine lets through', {
  retry: 0,
  timeout: 130_000,
}, async () => {
  let allowed = 0;
  await fc.assert(
    fc.asyncProperty(cases, async ({ open, rules: specs, note, replied, version }) => {
      const entries = [...(open ? [everyone] : []), ...specs].map(ruleOf);
      const row = noteOf(note);
      const server = await serverOf(entries.map(normalizeRule), row, replied);
      const { rules } = await answerMe(
        user.principal,
        scope,
        { ...desk.registry, rules: new Map(entries.map((one) => [one.id, one])) },
        async () => (replied ? [noteId] : []),
        changedFields(desk.registry, desk.api, version),
      );
      // A client holds the rules as JSON brings them.
      const carried: typeof rules = JSON.parse(JSON.stringify(rules));
      const shown = version === older ? inOlder(await server.shown()) : await server.shown();
      for (const action of [get, ...others, publish]) {
        const ofModule = action === publish;
        for (const field of ofModule ? [undefined] : [undefined, 'hint', 'title']) {
          const told = clientAnswer(carried, {
            action: action.name,
            reads: action.kind === 'query',
            subject: ofModule ? 'desk' : 'desk.note',
            row: shown,
            field: field === 'title' && version === older ? 'name' : field,
          });
          if (told !== 'yes') continue;
          allowed += 1;
          if (await server.admits(action, field)) continue;
          const asked = field === undefined ? action.ref : `${action.ref} of ${field}`;
          throw new Error(
            `The client reads ${asked} as allowed and the engine refuses it: ${JSON.stringify(rules)}`,
          );
        }
      }
    }),
    { seed: 20261225, numRuns: 30_000 },
  );
  expect(allowed).toBeGreaterThan(100_000);
});
