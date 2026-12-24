import { checkItem } from '../authorization/check-item.ts';
import { fieldComparison } from '../authorization/field-comparison.ts';
import { forbiddenError } from '../authorization/forbidden-error.ts';
import { plainRowMatcher } from '../authorization/plain-row-matcher.ts';
import { configStartRow } from '../dsl/config-start-row.ts';
import { errors } from '../errors/errors.ts';
import { configView } from '../model/config-view.ts';
import { createEntityRepository } from '../repositories/entity-repository.ts';
import type { GeneratedRead } from './generated-read-input.ts';
import { readSession } from './read-session.ts';

/**
 * The generated `config.get` (G10): the module's effective configuration, every set secret member
 * shown as `kw:withheld`. The input names nothing; the module is the action's own. The read plan
 * judges the tenant's notice row, or its start row while none is stored.
 */
export const configGet: GeneratedRead = async (input) => {
  const { entry, config, scope } = input;
  const stored = config?.(entry.module);
  if (
    entry.config === undefined ||
    stored === undefined ||
    stored === null ||
    scope.level !== 'tenant'
  ) {
    throw errors.internal(`"${input.action.ref}" has no configuration to read.`);
  }
  const { plan } = readSession(input).view;
  if (plan.kind !== 'always') {
    const found = await createEntityRepository(input.unit, entry).find({
      where: { op: 'eq', field: 'id', value: scope.tenantId },
      page: { first: 1 },
    });
    const verdict = checkItem(plan, {
      pre: found.rows[0] ?? configStartRow(scope.tenantId),
      matchers: { pre: plainRowMatcher(fieldComparison(entry.descriptor)) },
    });
    if (!verdict.allowed) {
      throw forbiddenError({
        rules: verdict.rules,
        reason: verdict.reason,
        action: input.action.ref,
      });
    }
  }
  return { values: configView(entry.config, stored as Readonly<Record<string, unknown>>) };
};
