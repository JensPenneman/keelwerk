import { defineCommand, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { credential } from '../entities/credential.ts';
import { ceremonyInvalid } from '../errors/ceremony-invalid.ts';
import { passkeyRefused } from '../errors/passkey-refused.ts';
import { tooManyRecords } from '../errors/too-many-records.ts';
import { livePasskeys } from '../lib/live-passkeys.ts';
import { verifyRegistration } from '../lib/verify-registration.ts';

/**
 * Finishes the registration of a passkey (17.2.2, WebAuthn 7.1): the ceremony must be the caller's
 * own, unused and unexpired, and the relying party unchanged; then `verifyRegistration` runs every
 * check on the answer. A refused answer writes nothing and logs the name of the failed check; the
 * ceremony is burnt by the failure bucket of the admission rule. On success the credential and the
 * used ceremony are written in one unit, both at the versions read, so two finishes of one ceremony
 * cannot both commit.
 */
const finishPasskeyRegistrationDef = defineCommand(authBase, {
  input: shape({
    ceremonyId: field.ref.own('ceremony'),
    label: field.string({ minLength: 1, maxLength: 60 }).optional(),
    credential: field.json(
      shape({
        id: field.string({ maxLength: 1366 }),
        rawId: field.string({ maxLength: 1366 }),
        type: field.string({ maxLength: 32 }),
        response: field.json(
          shape({
            // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
            clientDataJSON: field.string({ maxLength: 4096 }),
            attestationObject: field.string({ maxLength: 16384 }),
            transports: field.list(field.string({ maxLength: 32 })).optional(),
          }),
        ),
      }),
    ),
  }),
  output: shape({ credentialId: field.ref.own('credential') }),
  principal: 'user',
  errors: [ceremonyInvalid, passkeyRefused, tooManyRecords],
  execution: 'sync',
  *decide(input, ctx) {
    const current = yield* ctx.load.auth.ceremony.byId(input.ceremonyId);
    const now = ctx.clock.now();
    const subject = ctx.principal.subject;
    if (
      current === undefined ||
      current.kind !== 'register' ||
      current.usedAt !== undefined ||
      Temporal.Instant.compare(current.expiresAt, now) <= 0 ||
      current.subject !== subject ||
      current.userHandle === undefined
    ) {
      throw ceremonyInvalid();
    }
    const party = yield* ctx.load.auth.relyingParty.one({ where: { slot: 'tenant' } });
    if (party === undefined || party.rpId !== current.rpId) throw ceremonyInvalid();
    const taken = yield* ctx.load.auth.credential.exists({
      passkeyId: input.credential.rawId,
      kind: 'passkey',
    });
    const live = yield* livePasskeys(ctx, subject);
    const checked = verifyRegistration(current, party, input.credential, {
      taken,
      live: live.length,
    });
    if (!checked.ok) {
      ctx.log.info('passkey registration refused', {
        ceremonyId: input.ceremonyId,
        check: checked.check,
      });
      throw checked.check === 'tooMany' ? tooManyRecords() : passkeyRefused();
    }
    const label = input.label?.trim();
    const id = yield* ctx.newId(credential);
    return {
      events: [
        ctx.write.auth.credential.create({
          id,
          subject,
          kind: 'passkey',
          ...(label === undefined || label === '' ? {} : { label }),
          ...checked.value,
          userHandle: current.userHandle,
          rpId: current.rpId,
          addedBy: 'session',
        }),
        ctx.write.auth.ceremony.update(current, { usedAt: now }),
      ],
      result: { credentialId: id },
    };
  },
});

type FinishPasskeyRegistrationPart = typeof finishPasskeyRegistrationDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface FinishPasskeyRegistration extends FinishPasskeyRegistrationPart {}
export const finishPasskeyRegistration: FinishPasskeyRegistration = finishPasskeyRegistrationDef;
