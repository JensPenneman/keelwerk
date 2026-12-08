import { defineCommand, field, shape } from '@keelwerk/core';
import { encodeBase64Url } from '@keelwerk/core/wire';
import { authBase } from '../base.ts';
import { ceremony } from '../entities/ceremony.ts';
import { passkeysNotConfigured } from '../errors/passkeys-not-configured.ts';
import { ceremonyMinutes } from '../lib/ceremony-minutes.ts';

const challengeBytes = 32;

/**
 * Starts a passkey sign-in (17.2.2): a ceremony of five minutes and the options for the browser. The
 * start names no account: the options carry no `allowCredentials`, so the browser offers the
 * discoverable passkeys it holds for the relying party. It reads only the relying party and its
 * answer is the same for every caller (only the ceremony id and the challenge are new), so nothing in
 * it tells whether any account exists or has passkeys. The challenge is no secret, so the receipt keeps
 * the answer and a replay of the same command id answers it again.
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
    const challenge = encodeBase64Url(yield* ctx.random(challengeBytes));
    const id = yield* ctx.newId(ceremony);
    return {
      events: [
        ctx.write.auth.ceremony.create({
          id,
          kind: 'signIn',
          challenge,
          rpId: party.rpId,
          expiresAt: ctx.clock.now().add({ minutes: ceremonyMinutes }),
        }),
      ],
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
