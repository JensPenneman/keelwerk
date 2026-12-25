import { conditionFields } from '../conditions/condition-fields.ts';
import type { PrincipalContext } from '../contexts/principal-context.ts';
import { ownedPrincipal } from '../principals/owned-principal.ts';
import type { Principal } from '../principals/principal.ts';
import type { Scope } from '../storage/scope.ts';
import type { CaslRule } from './casl-rule.ts';
import type { RelationNode } from './condition-to-mongo.ts';
import { conditionToMongo } from './condition-to-mongo.ts';
import { isAlways } from './is-always.ts';
import { isNever } from './is-never.ts';
import type { NormalizedRule } from './normalized-rule.ts';
import { readActionNames } from './read-action-names.ts';
import type { ExportKind } from './reads-as-written.ts';
import type { RuleConditions } from './rule-conditions.ts';
import { ruleConditions } from './rule-conditions.ts';
import { takesInput } from './takes-input.ts';

function subjectOf(rule: NormalizedRule): string {
  const { target } = rule;
  if (target.kind === 'entity') return target.ref;
  return target.kind === 'module' ? target.module : 'all';
}

/**
 * The action names the rule covers once aliases are expanded; `read` and `manage` stand for their
 * groups. `read` stands for queries of entities, so a rule over a module names its own reads one by
 * one. An action named by its reference (`doc.post.update`) is exported by its name where it is
 * one of the rule's target, and in every rule over a selector; any other keeps the reference.
 */
function actionsOf(rule: NormalizedRule): readonly string[] {
  const { all, reads, names } = rule.actions;
  if (all) return ['manage'];
  const prefix = `${subjectOf(rule)}.`;
  const selector = rule.target.kind === 'selector';
  const plain = new Set(
    [...names].map((name) => {
      if (selector) return name.slice(name.lastIndexOf('.') + 1);
      return name.startsWith(prefix) ? name.slice(prefix.length) : name;
    }),
  );
  const grouped = reads && rule.target.kind !== 'module' ? ['read'] : [];
  return [...grouped, ...[...plain].filter((name) => name !== 'read').sort()];
}

/** The exported action names that read; every other name may write. */
const readNames: ReadonlySet<string> = new Set(['read', ...readActionNames]);

/** The exported action names that read or change a stored row only; every other name may create a row. */
const storedRowNames: ReadonlySet<string> = new Set([...readNames, 'update', 'archive', 'restore']);

/** Whether some action of the rule lies outside the names given. */
function reachesBeyond(action: readonly string[], names: ReadonlySet<string>): boolean {
  return action.some((name) => !names.has(name));
}

/**
 * Whether a rule's `check` is the server's to judge: where its `where` alone, all a client is given,
 * would show more than the gate and the plans allow, or would leave a deny's `check` unsaid.
 */
function serverJudges(
  effect: NormalizedRule['effect'],
  action: readonly string[],
  { where, check }: RuleConditions,
): boolean {
  if (check === null) return false;
  if (effect === 'deny') {
    // A deny whose check is every row meets a change by its `where` and a create on every new row.
    return !isAlways(check) || (!isAlways(where) && reachesBeyond(action, storedRowNames));
  }
  // An allow whose check is no row admits no write and opens its reads by its `where`.
  if (isNever(check)) return reachesBeyond(action, readNames);
  return !isAlways(check) && reachesBeyond(action, storedRowNames);
}

/** The entry of one rule: `whole` with the rule's conditions, `serverOnly`, or none when it matches no row. */
function entryOf(
  rule: NormalizedRule,
  whole: CaslRule,
  context: PrincipalContext,
  input: ExportCaslRulesInput,
): CaslRule | undefined {
  const serverOnly: CaslRule = { ...whole, serverOnly: true };
  const { when } = rule.entry;
  // A selector rule covers actions by kind or transport, which a client cannot evaluate, and a `when`
  // that takes the call's input answers per call.
  if (rule.target.kind === 'selector' || (when !== undefined && takesInput(when, context)))
    return serverOnly;
  if (when !== undefined && when(context, undefined) !== true) return undefined;
  // A module-level action has no row: the `when` of its rules decides alone.
  if (rule.target.kind === 'module') return whole;
  const conditions = ruleConditions(rule, context);
  if (isNever(conditions.where)) return undefined;
  // CASL takes no empty field list, and such an allow still shows the row: the server judges it.
  if (rule.effect === 'allow' && rule.fields?.size === 0) return serverOnly;
  const entity = subjectOf(rule);
  const named = [...(whole.fields ?? []), ...conditionFields(conditions.where).fields];
  if (named.some((field) => input.fieldKind?.(entity, field) === 'absent')) return serverOnly;
  if (serverJudges(rule.effect, whole.action, conditions)) return serverOnly;
  // A deny rule never resolves a quantifier: a bounded set of ids would turn "deny these" into "allow the rest".
  const reach =
    input.reach === undefined || rule.effect === 'deny'
      ? undefined
      : (node: RelationNode) => input.reach?.(entity, node);
  const mongo = conditionToMongo(conditions.where, reach, (field) =>
    input.fieldKind?.(entity, field),
  );
  if (mongo === undefined) return serverOnly;
  return Object.keys(mongo).length === 0 ? whole : { ...whole, conditions: mongo };
}

/** What `exportCaslRules` reads. */
export interface ExportCaslRulesInput {
  readonly rules: readonly NormalizedRule[];
  readonly principal: Principal;
  readonly scope: Scope;
  /**
   * The ids of the rows of `entity` that meet a relation quantifier for this principal, or
   * `undefined` when that set is unbounded. Without it every rule with a quantifier is `serverOnly`.
   */
  readonly reach?: (entity: string, node: RelationNode) => readonly string[] | undefined;
  /**
   * What a client's row carries of a field of an entity: `contains` and the form of an operand depend
   * on it, and a rule that names an `absent` field is the server's.
   */
  readonly fieldKind?: (entity: string, field: string) => ExportKind | undefined;
}

/**
 * The principal's effective rules in CASL's raw-rule shape (section 8.7): the rules that cover the
 * principal's kind, with their conditions evaluated for the principal (its id, roles and
 * memberships are already values in the conditions) and written in the mongo form CASL's matcher
 * reads. A rule with a relation quantifier carries the ids `reach` resolved, or is `serverOnly`
 * when the set is unbounded or the rule cannot be evaluated here. A rule that matches no row is
 * left out. A rule is `serverOnly` too when its `check` is the server's to judge (`serverJudges`),
 * when its `when` takes the call's input and when a callback of it reads `ctx.flags`. Allow rules
 * come first and deny (`inverted`) rules after them, each group in rule id order, so a deny
 * overrides in CASL as it does here and one principal exports one list.
 */
export function exportCaslRules(given: ExportCaslRulesInput): readonly CaslRule[] {
  const input = { ...given, principal: ownedPrincipal(given.principal) };
  const context: PrincipalContext = {
    principal: input.principal,
    scope: input.scope,
    // The flags of a call are the server's: a rule that reads them ends in the catch below.
    get flags(): never {
      throw new Error('The client export reads no flags.');
    },
  };
  const out: CaslRule[] = [];
  const ordered = [...input.rules].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  for (const rule of ordered) {
    if (rule.entry.disabled) continue;
    if (rule.principals !== null && !rule.principals.has(input.principal.kind)) continue;
    // A deny with an empty field list denies the row, as one without a list does, and an action of a
    // module has no fields.
    const rowWide =
      rule.target.kind === 'module' || (rule.effect === 'deny' && rule.fields?.size === 0);
    const listed = rowWide || rule.fields?.size === 0 ? null : rule.fields;
    const whole: CaslRule = {
      action: actionsOf(rule),
      subject: subjectOf(rule),
      ...(rule.effect === 'deny' ? { inverted: true as const } : {}),
      ...(listed === null ? {} : { fields: [...listed].sort() }),
      ...(rule.reason === undefined ? {} : { reason: rule.reason }),
    };
    try {
      const entry = entryOf(rule, whole, context, input);
      if (entry !== undefined) out.push(entry);
    } catch {
      out.push({ ...whole, serverOnly: true });
    }
  }
  // CASL lets the later rule win and Keelwerk lets a deny override (section 8.7): denies come last.
  return [
    ...out.filter((rule) => rule.inverted !== true),
    ...out.filter((rule) => rule.inverted === true),
  ];
}
