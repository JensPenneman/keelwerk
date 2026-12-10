import type { CompositionProblem } from './composition-problem.ts';
import type { ExtensionFillEntry } from './extension-fill-entry.ts';
import type { ExtensionPointEntry } from './extension-point-entry.ts';

/**
 * `emptyExtensionPoints` (sections 5.5 and 4.7, S-160): a point with fewer fillers than it needs.
 * A point needs `min` fillers when it declares one, else 1 for a `single` point without a default,
 * else 0. Compose reports it as a warning (`bindExtensionFills`); the boot refuses it as an error
 * (`composePhase`), judged on the fills the served registry holds.
 */
export function checkExtensionCardinality(
  points: ReadonlyMap<string, ExtensionPointEntry>,
  fills: ReadonlyMap<string, readonly ExtensionFillEntry[]>,
  severity: CompositionProblem['severity'],
): readonly CompositionProblem[] {
  const problems: CompositionProblem[] = [];
  for (const [ref, point] of points) {
    const needed = point.min ?? (point.mode === 'single' && !point.hasDefault ? 1 : 0);
    const count = (fills.get(ref) ?? []).length;
    if (count < needed) {
      problems.push({
        code: 'emptyExtensionPoints',
        severity,
        message: `'${ref}' has ${count} of the ${needed} fillers it needs.`,
        module: point.module,
        ref,
      });
    }
  }
  return problems;
}
