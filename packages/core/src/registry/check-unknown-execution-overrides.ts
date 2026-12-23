import type { ActionEntry } from './action-entry.ts';
import type { ComposableApp } from './composable-app.ts';
import { compositionError } from './composition-error.ts';
import type { CompositionProblem } from './composition-problem.ts';

/**
 * `unknownExecutionOverrides`: an execution override names no command of the app (case 12), or a
 * module's `config.set`, which always runs at once (G10).
 */
export function checkUnknownExecutionOverrides(
  app: ComposableApp,
  actions: ReadonlyMap<string, ActionEntry>,
): readonly CompositionProblem[] {
  return Object.keys(app.execution).flatMap((ref) => {
    const action = actions.get(ref);
    if (action?.kind === 'command' && action.generated !== 'configSet') return [];
    const why =
      action === undefined || action.kind !== 'command'
        ? 'which is not a command of the app'
        : 'the configuration change of a tenant, which always runs at once';
    return [
      compositionError(
        'unknownExecutionOverrides',
        `defineApp({ execution }) names '${ref}', ${why}.`,
        { ref },
      ),
    ];
  });
}
