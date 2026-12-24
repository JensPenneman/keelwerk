import { principalKinds } from '../principals/principal-kinds.ts';
import { compositionError } from './composition-error.ts';
import type { CompositionProblem } from './composition-problem.ts';
import type { RuleEntry } from './rule-entry.ts';

/**
 * Who an enabled rule admits is said, and in the five principal kinds (section 8.1):
 * - `allowWithoutPrincipal`: an allow names no principal kind and does not say `public: true`;
 * - `publicRuleConflict`: `public: true` stands on a deny or beside a principal list;
 * - `unknownPrincipalKind`: a principal list is empty or names a kind other than the five.
 * It judges the rules of every source alike: the modules' rules, their contributions and
 * conditional parts, and the app's `policies.add` and `policies.replace`. `public: false` is the
 * same as no `public`; a disabled rule is not judged.
 */
export function checkRulePrincipals(
  rules: ReadonlyMap<string, RuleEntry>,
): readonly CompositionProblem[] {
  const problems: CompositionProblem[] = [];
  const refuse = (rule: RuleEntry, code: string, message: string) =>
    problems.push(compositionError(code, message, { module: rule.module, ref: rule.id }));
  for (const rule of rules.values()) {
    if (rule.disabled) continue;
    const { principal } = rule;
    const kinds = typeof principal === 'string' ? [principal] : principal;
    const open = rule.public === true;
    if (open && (rule.effect === 'deny' || kinds !== undefined)) {
      refuse(
        rule,
        'publicRuleConflict',
        `The rule '${rule.id}' says public: true, which only an allow without a principal list says.`,
      );
    } else if (rule.effect === 'allow' && kinds === undefined && !open) {
      refuse(
        rule,
        'allowWithoutPrincipal',
        `The allow rule '${rule.id}' names no principal kind: list the kinds it admits, or say public: true to admit every caller, the anonymous one included.`,
      );
    }
    if (
      kinds !== undefined &&
      (kinds.length === 0 || kinds.some((kind) => !principalKinds.includes(kind)))
    ) {
      refuse(
        rule,
        'unknownPrincipalKind',
        `The rule '${rule.id}' lists ${kinds.length === 0 ? 'no principal kind' : `'${kinds.join("', '")}'`}: a principal list names one or more of anonymous, user, service, operator and system.`,
      );
    }
  }
  return problems;
}
