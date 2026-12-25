import type { ComposableApp } from './composable-app.ts';
import type { CompositionProblem } from './composition-problem.ts';
import type { Registry } from './registry.ts';
import { undeclaredResolver } from './undeclared-resolver.ts';

/**
 * `principalEntityMissing`: a resolver filled into `core.principalResolvers` that no entity names as
 * its `principal` and that does not say `rows: null` (`undeclaredResolver`). Only fills that are values
 * are looked at: a bound fill is a factory, whose resolvers are looked at when it is first built.
 */
export function checkPrincipalEntities(
  _app: ComposableApp,
  registry: Registry,
): readonly CompositionProblem[] {
  const problems: CompositionProblem[] = [];
  for (const { module, bound, fill } of registry.fills.get('core.principalResolvers') ?? []) {
    if (bound) continue;
    for (const resolver of Array.isArray(fill) ? (fill as readonly unknown[]) : [fill]) {
      const message = undeclaredResolver(registry, module, resolver);
      if (message === undefined) continue;
      problems.push({
        code: 'principalEntityMissing',
        severity: 'error',
        message,
        module,
        ref: String(Reflect.get(resolver as object, 'id')),
      });
    }
  }
  return problems;
}
