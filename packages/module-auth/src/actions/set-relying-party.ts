import { defineCommand, errors, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { relyingParty } from '../entities/relying-party.ts';
import { relyingPartyInUse } from '../errors/relying-party-in-use.ts';
import { drawChallengeKey } from '../lib/draw-challenge-key.ts';
import { relyingPartyProblem } from '../lib/relying-party-problem.ts';

/**
 * Sets the relying party of the tenant: the host name its passkeys belong to and the origins that
 * may ask for them (17.2.2). Only an operator does it, once per tenant at setup; a second call
 * replaces the first. Without it every passkey ceremony start refuses. Every call draws a new
 * challenge key, so the sign-ins that were open end. A new rpId under a live passkey bound to the
 * current one is refused with `auth.relying_party_in_use` and nothing is written, unless
 * `abandonPasskeys` is true: then the passkeys stop working and a warning line says so. The unit is
 * serializable so that a registration finishing beside the move cannot leave a passkey under the old id.
 */
const setRelyingPartyDef = defineCommand(authBase, {
  input: shape({
    rpId: field.string({ minLength: 1, maxLength: 253 }),
    name: field.string({ minLength: 1, maxLength: 64 }),
    origins: field.list(field.string({ maxLength: 300 })),
    abandonPasskeys: field.boolean().optional(),
  }),
  output: shape({ rpId: field.string() }),
  errors: [relyingPartyInUse],
  principal: 'operator',
  execution: 'sync',
  isolation: 'serializable',
  *decide(input, ctx) {
    const problem = relyingPartyProblem(input.rpId, input.origins);
    if (problem !== undefined) throw errors.validation(problem);
    const current = yield* ctx.load.auth.relyingParty.one({ where: { slot: 'tenant' } });
    if (current !== undefined && current.rpId !== input.rpId) {
      const bound = yield* ctx.load.auth.credential.many({
        where: { kind: 'passkey', revokedAt: { isNull: true }, rpId: current.rpId },
        limit: 1,
      });
      if (bound.length > 0) {
        if (input.abandonPasskeys !== true) throw relyingPartyInUse();
        ctx.log.warn('relying party moved with passkeys', { from: current.rpId, to: input.rpId });
      }
    }
    const values = {
      rpId: input.rpId,
      name: input.name,
      origins: input.origins,
      challengeKey: yield* drawChallengeKey(ctx),
    };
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
