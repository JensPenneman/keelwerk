import { defineCommand, field, shape, type UpdateDraft } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { ceremony } from '../entities/ceremony.ts';
import { passkeysNotConfigured } from '../errors/passkeys-not-configured.ts';
import { ceremonyMinutes } from '../lib/ceremony-minutes.ts';
import { drawChallengeKey } from '../lib/draw-challenge-key.ts';
import { signInChallenge } from '../lib/sign-in-challenge.ts';

/**
 * Starts a passkey sign-in (17.2.2): a ceremony id and the options for the browser. The start names
 * no account: the options carry no `allowCredentials`, so the browser offers the discoverable
 * passkeys it holds for the relying party. It writes no row: the challenge carries its own expiry (five
 * minutes) and a MAC under the tenant's challenge key, which the finish checks. The key is drawn
 * here once for a relying party that has none yet (a row made before the key existed) and
 * replaced by every `setRelyingParty`. The answer is the same for every caller (only the ceremony id
 * and the challenge are new), so nothing in it tells whether any account exists or has passkeys. The
 * challenge is no secret, so the receipt keeps the answer and a replay of the same command id answers it again.
 */
const startPasskeySignInDef = defineCommand(authBase, {
  output: shape({
    ceremonyId: field.ref.own('ceremony'),
    options: field.json(
      shape({
        challenge: field.string(),
        timeout: field.integer(),
        rpId: field.string(),
        userVerification: field.enum(['required']),
      }),
    ),
  }),
  errors: [passkeysNotConfigured],
  auth: { public: true },
  execution: 'sync',
  *decide(_input, ctx) {
    const party = yield* ctx.load.auth.relyingParty.one({ where: { slot: 'tenant' } });
    if (party === undefined) throw passkeysNotConfigured();
    let key: string;
    let events: readonly UpdateDraft[] = [];
    if (party.challengeKey === undefined) {
      key = yield* drawChallengeKey(ctx);
      events = [ctx.write.auth.relyingParty.update(party, { challengeKey: key })];
    } else {
      key = yield* ctx.secrets.reveal(party.challengeKey, 'passkey sign-in challenge');
    }
    const id = yield* ctx.newId(ceremony);
    const challenge = signInChallenge(
      key,
      id,
      party.rpId,
      ctx.clock.now().add({ minutes: ceremonyMinutes }),
    );
    return {
      events,
      result: {
        ceremonyId: id,
        options: {
          challenge,
          timeout: ceremonyMinutes * 60_000,
          rpId: party.rpId,
          userVerification: 'required' as const,
        },
      },
    };
  },
});

type StartPasskeySignInPart = typeof startPasskeySignInDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface StartPasskeySignIn extends StartPasskeySignInPart {}
export const startPasskeySignIn: StartPasskeySignIn = startPasskeySignInDef;
