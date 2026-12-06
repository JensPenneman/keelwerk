import { defineCommand, field, shape } from '@keelwerk/core';
import { encodeBase64Url } from '@keelwerk/core/wire';
import { authBase } from '../base.ts';
import { ceremony } from '../entities/ceremony.ts';
import { passkeysNotConfigured } from '../errors/passkeys-not-configured.ts';
import { reauthenticationRequired } from '../errors/reauthentication-required.ts';
import { tooManyRecords } from '../errors/too-many-records.ts';
import { ceremonyMinutes } from '../lib/ceremony-minutes.ts';
import { isRecentlyAuthenticated } from '../lib/is-recently-authenticated.ts';
import { livePasskeys } from '../lib/live-passkeys.ts';
import { maxPasskeys } from '../lib/max-passkeys.ts';
import { passkeyAlgorithms } from '../lib/passkey-algorithms.ts';

const challengeBytes = 32;
const timeoutMs = ceremonyMinutes * 60_000;

/** The browser's creation options (WebAuthn's JSON form) without the names of the person, which the app adds. */
const creationOptions = shape({
  rp: field.json(shape({ id: field.string(), name: field.string() })),
  user: field.json(shape({ id: field.string() })),
  challenge: field.string(),
  pubKeyCredParams: field.list(
    field.json(shape({ type: field.enum(['public-key']), alg: field.integer() })),
  ),
  timeout: field.integer(),
  excludeCredentials: field.list(
    field.json(
      shape({
        id: field.string(),
        type: field.enum(['public-key']),
        transports: field.list(field.string()).optional(),
      }),
    ),
  ),
  authenticatorSelection: field.json(
    shape({
      residentKey: field.enum(['required']),
      requireResidentKey: field.boolean(),
      userVerification: field.enum(['required']),
    }),
  ),
  attestation: field.enum(['none']),
});

/**
 * Starts the registration of a passkey for the signed-in person (17.2.2): a recent sign-in, the
 * tenant's relying party, fewer than 25 live passkeys; then a ceremony of five minutes and the
 * options for the browser. The options hold the credential ids to exclude, so they are shown once and
 * never kept in the receipt. All passkeys of a subject share one user handle, so an authenticator
 * that holds one replaces it instead of adding another; the handle is random, never the subject.
 */
const startPasskeyRegistrationDef = defineCommand(authBase, {
  input: shape({}),
  output: shape({ ceremonyId: field.ref.own('ceremony'), options: field.json(creationOptions) }),
  shownOnce: ['options'],
  principal: 'user',
  errors: [reauthenticationRequired, passkeysNotConfigured, tooManyRecords],
  execution: 'sync',
  *decide(_input, ctx) {
    if (!(yield* isRecentlyAuthenticated(ctx))) throw reauthenticationRequired();
    const party = yield* ctx.load.auth.relyingParty.one({ where: { slot: 'tenant' } });
    if (party === undefined) throw passkeysNotConfigured();
    const subject = ctx.principal.subject;
    const live = yield* livePasskeys(ctx, subject);
    if (live.length >= maxPasskeys) throw tooManyRecords();
    const challenge = encodeBase64Url(yield* ctx.random(challengeBytes));
    const userHandle =
      live.find((row) => row.userHandle !== undefined)?.userHandle ??
      encodeBase64Url(yield* ctx.random(challengeBytes));
    const id = yield* ctx.newId(ceremony);
    return {
      events: [
        ctx.write.auth.ceremony.create({
          id,
          kind: 'register',
          subject,
          challenge,
          rpId: party.rpId,
          userHandle,
          expiresAt: ctx.clock.now().add({ minutes: ceremonyMinutes }),
        }),
      ],
      result: {
        ceremonyId: id,
        options: {
          rp: { id: party.rpId, name: party.name },
          user: { id: userHandle },
          challenge,
          pubKeyCredParams: passkeyAlgorithms.map((alg) => ({ type: 'public-key' as const, alg })),
          timeout: timeoutMs,
          excludeCredentials: live.flatMap((row) =>
            row.passkeyId === undefined || row.rpId !== party.rpId
              ? []
              : [
                  {
                    id: row.passkeyId,
                    type: 'public-key' as const,
                    ...(row.transports === undefined ? {} : { transports: row.transports }),
                  },
                ],
          ),
          authenticatorSelection: {
            residentKey: 'required' as const,
            requireResidentKey: true,
            userVerification: 'required' as const,
          },
          attestation: 'none' as const,
        },
      },
    };
  },
});

type StartPasskeyRegistrationPart = typeof startPasskeyRegistrationDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface StartPasskeyRegistration extends StartPasskeyRegistrationPart {}
export const startPasskeyRegistration: StartPasskeyRegistration = startPasskeyRegistrationDef;
