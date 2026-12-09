import type { ComposableApp } from './composable-app.ts';
import { compositionError } from './composition-error.ts';
import type { CompositionProblem } from './composition-problem.ts';
import { selectModules } from './select-modules.ts';

/**
 * `contractProvidedTwice` (sections 5.2 and G14, S-160): a contract listed in the `provides` of more
 * than one selected module. One error per contract, on the second provider in the app's order.
 * Modules are counted once per id (`selectModules`), so a module listed twice is only
 * `duplicateModuleIds`.
 */
export function checkContractProviders(app: ComposableApp): readonly CompositionProblem[] {
  const providers = new Map<string, string[]>();
  for (const module of selectModules(app).byId.values()) {
    for (const contract of module.provides) {
      const ids = providers.get(contract.contract) ?? [];
      ids.push(module.id);
      providers.set(contract.contract, ids);
    }
  }
  const problems: CompositionProblem[] = [];
  for (const [name, ids] of providers) {
    const [first, second] = ids;
    if (first === undefined || second === undefined) continue;
    problems.push(
      compositionError(
        'contractProvidedTwice',
        `The contract '${name}' is provided by '${first}' and '${second}'; one selected module may provide it.`,
        { module: second, ref: name },
      ),
    );
  }
  return problems;
}
