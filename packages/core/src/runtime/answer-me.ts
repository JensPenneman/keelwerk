import type { RelationNode } from '../authorization/condition-to-mongo.ts';
import { exportCaslRules } from '../authorization/export-casl-rules.ts';
import { exportKindOf } from '../authorization/export-kind-of.ts';
import { normalizeRule } from '../authorization/normalize-rule.ts';
import type { ExportKind } from '../authorization/reads-as-written.ts';
import type { MeDocument } from '../core-module/me-document.ts';
import type { Principal } from '../principals/principal.ts';
import type { Registry } from '../registry/registry.ts';
import type { Scope } from '../storage/scope.ts';
import type { RelationReach } from './relation-reach.ts';

function idOf(principal: Principal): string | undefined {
  switch (principal.kind) {
    case 'user':
      return String(principal.subject);
    case 'service':
    case 'operator':
      return principal.id;
    case 'anonymous':
    case 'system':
      return undefined;
  }
}

function keyOf(entity: string, node: RelationNode): string {
  return `${entity}\u0000${JSON.stringify(node)}`;
}

/**
 * The answer of `core.me` (section 8.7): the principal of the session and its effective rules in
 * CASL raw-rule shape. A rule with a relation quantifier carries the ids `reach` resolves for it
 * (up to its cap), and is `serverOnly` when `reach` answers `undefined` or is absent. The export
 * is synchronous, so a first pass collects the quantifiers it meets, they are resolved together,
 * and a second pass writes the rules with the answers. `changed` holds the fields, as
 * `<entity>.<field>`, that the caller's API version shows in another way: a rule that names one is
 * `serverOnly`.
 */
export async function answerMe(
  principal: Principal,
  scope: Scope,
  registry: Pick<Registry, 'rules'> & Partial<Pick<Registry, 'entities'>>,
  reach?: RelationReach,
  changed: ReadonlySet<string> = new Set(),
): Promise<MeDocument> {
  const id = idOf(principal);
  const rules = [...registry.rules.values()]
    .filter((rule) => rule.disabled !== true)
    .map(normalizeRule);
  const fieldKind = (entity: string, name: string): ExportKind | undefined =>
    changed.has(`${entity}.${name}`)
      ? 'absent'
      : exportKindOf(registry.entities?.get(entity)?.descriptor, name);
  const asked = new Map<string, { entity: string; node: RelationNode }>();
  if (reach !== undefined) {
    exportCaslRules({
      rules,
      principal,
      scope,
      fieldKind,
      reach: (entity, node) => {
        asked.set(keyOf(entity, node), { entity, node });
        return [];
      },
    });
  }
  const resolved = new Map<string, readonly string[] | undefined>();
  await Promise.all(
    [...asked].map(async ([key, one]) => {
      resolved.set(key, await reach?.(one.entity, one.node));
    }),
  );
  return {
    principal: {
      kind: principal.kind,
      ...(id === undefined ? {} : { id }),
      roles: principal.roles,
      memberships: principal.memberships,
      scope: principal.scope,
      via: principal.via,
      ...(principal.expiresAt === undefined ? {} : { expiresAt: principal.expiresAt.toString() }),
      ...(principal.apiVersion === undefined ? {} : { apiVersion: principal.apiVersion }),
    },
    rules: exportCaslRules({
      rules,
      principal,
      scope,
      fieldKind,
      ...(reach === undefined
        ? {}
        : { reach: (entity, node) => resolved.get(keyOf(entity, node)) }),
    }),
  };
}
