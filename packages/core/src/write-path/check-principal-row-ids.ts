import type { RecordedAnswer } from '../events/recorded-answer.ts';
import { refuseRequest } from '../interpreter/refuse-request.ts';
import type { Principal } from '../principals/principal.ts';
import type { AnyDraft } from '../protocol/any-draft.ts';
import type { Registry } from '../registry/registry.ts';

/**
 * Refuses a new row of an entity whose rows are principals (`principal`, section 8.5) under an id this
 * decision did not mint: the id of such a row stands for a principal wherever one is recorded, so no
 * caller names it but an operator, who brings rows of another system in under their ids.
 */
export function checkPrincipalRowIds(
  registry: Pick<Registry, 'entities'>,
  principal: Principal,
  drafts: readonly AnyDraft[],
  answers: readonly RecordedAnswer[],
): void {
  if (principal.kind === 'operator') return;
  for (const { kind, entity, id } of drafts) {
    if (kind !== 'create') continue;
    if (registry.entities.get(entity)?.descriptor.principal === undefined) continue;
    const minted = answers.some(
      (one) => one.kind === 'id' && one.entity === entity && one.value === id,
    );
    if (minted) continue;
    throw refuseRequest(
      `a named id for a new ${entity}`,
      'its rows are principals, so the command that creates one mints its id with ctx.newId, or an operator names it',
    );
  }
}
