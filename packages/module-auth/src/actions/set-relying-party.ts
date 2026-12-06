import { defineCommand, errors, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { relyingParty } from '../entities/relying-party.ts';
import { relyingPartyProblem } from '../lib/relying-party-problem.ts';

/**
 * Sets the relying party of the tenant: the host name its passkeys belong to and the origins that
 * may ask for them (17.2.2). Only an operator does it, once per tenant at setup; a second call
 * replaces the first. Without it every passkey ceremony start refuses.
 */
const setRelyingPartyDef = defineCommand(authBase, {
  input: shape({
    rpId: field.string({ minLength: 1, maxLength: 253 }),
    name: field.string({ minLength: 1, maxLength: 64 }),
    origins: field.list(field.string({ maxLength: 300 })),
  }),
  output: shape({ rpId: field.string() }),
  principal: 'operator',
  execution: 'sync',
  *decide(input, ctx) {
    const problem = relyingPartyProblem(input.rpId, input.origins);
    if (problem !== undefined) throw errors.validation(problem);
    const current = yield* ctx.load.auth.relyingParty.one({ where: { slot: 'tenant' } });
    const values = { rpId: input.rpId, name: input.name, origins: input.origins };
    return {
      events: [
        current === undefined
          ? ctx.write.auth.relyingParty.create({
              id: yield* ctx.newId(relyingParty),
              slot: 'tenant',
              ...values,
            })
          : ctx.write.auth.relyingParty.update(current, values),
      ],
      result: { rpId: input.rpId },
    };
  },
});

type SetRelyingPartyPart = typeof setRelyingPartyDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface SetRelyingParty extends SetRelyingPartyPart {}
export const setRelyingParty: SetRelyingParty = setRelyingPartyDef;
