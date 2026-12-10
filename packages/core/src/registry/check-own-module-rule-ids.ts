import { ownModuleRulePrefix } from '../authorization/own-module-rule-prefix.ts';
import { compositionError } from './composition-error.ts';
import type { CompositionProblem } from './composition-problem.ts';
import type { RuleEntry } from './rule-entry.ts';

/**
 * `reservedRuleIds`: a declared rule whose id starts with `core.ownModule.`, the prefix of the
 * kernel's default rules, is refused at compose instead of at the first decision that reads the
 * rules (`effectiveRules` throws on it).
 */
export function checkOwnModuleRuleIds(
  rules: ReadonlyMap<string, RuleEntry>,
): readonly CompositionProblem[] {
  const problems: CompositionProblem[] = [];
  for (const rule of rules.values()) {
    if (!rule.id.startsWith(ownModuleRulePrefix)) continue;
    problems.push(
      compositionError(
        'reservedRuleIds',
        `The rule '${rule.id}' uses the id prefix '${ownModuleRulePrefix}' that the core keeps for its default rules.`,
        { module: rule.module, ref: rule.id },
      ),
    );
  }
  return problems;
}
