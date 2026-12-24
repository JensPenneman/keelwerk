import { compositionError } from './composition-error.ts';
import type { CompositionProblem } from './composition-problem.ts';
import { probeContext } from './probe-context.ts';
import type { RuleEntry } from './rule-entry.ts';

/**
 * `whenFailsWithoutInput`: the `when` of an enabled rule over a selector or over an entity's
 * actions throws when it runs without an input (section 8.1). Such a rule is also selected where no
 * call input is known (a caller's reads, the ability, the client export, the runtime's own writes),
 * so the registry runs each such `when` once on an inert context without an input. A rule over a
 * module-level action is selected at its calls, and by `ability.can` and explain with the input
 * they are given; it is not run here, so its `when` reads the input as optional where those run
 * without one.
 */
export function checkWhenWithoutInput(
  rules: ReadonlyMap<string, RuleEntry>,
): readonly CompositionProblem[] {
  const problems: CompositionProblem[] = [];
  for (const rule of rules.values()) {
    const { when, subject } = rule;
    if (rule.disabled || when === undefined) continue;
    if ('module' in subject && subject.entity === undefined) continue;
    try {
      when.call(rule, probeContext(), undefined);
    } catch {
      problems.push(
        compositionError(
          'whenFailsWithoutInput',
          `The when of the rule '${rule.id}' throws when it runs without an input: read the input as optional (input?.name), since this rule is also selected where no call input is known.`,
          { module: rule.module, ref: rule.id },
        ),
      );
    }
  }
  return problems;
}
