import { defineCommand, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { ceremonyInvalid } from '../errors/ceremony-invalid.ts';
import { passkeyRefused } from '../errors/passkey-refused.ts';
import { tooManyRecords } from '../errors/too-many-records.ts';
import { finishRegistration } from '../lib/finish-registration.ts';
import { registrationCredential } from '../lib/registration-credential.ts';

/**
 * Finishes the registration of a passkey (17.2.2, WebAuthn 7.1): the ceremony must be the caller's
 * own, made by a signed-in start (a link ceremony is refused), unused and unexpired, with its user
 * handle; then `finishRegistration` checks the relying party and every part of the answer. A refused
 * answer writes nothing and logs the name of the failed check; the ceremony is burnt by the failure
 * bucket of the admission rule. On success the credential and the used ceremony are written in one
 * unit, both at the versions read, so two finishes of one ceremony cannot both commit. The finish is
 * serializable: on PostgreSQL two finishes of one subject at the same moment cannot both commit, so
 * the cap of 25 passkeys holds. Registration stores no name for the passkey (a rename sets one). The
 * browser's `clientExtensionResults`, `authenticatorAttachment` and the copies of the attestation in
 * the response are accepted and ignored.
 */
const finishPasskeyRegistrationDef = defineCommand(authBase, {
  input: shape({
    ceremonyId: field.ref.own('ceremony'),
    credential: field.json(registrationCredential),
  }),
  output: shape({ credentialId: field.ref.own('credential') }),
  principal: 'user',
  errors: [ceremonyInvalid, passkeyRefused, tooManyRecords],
  execution: 'sync',
  isolation: 'serializable',
  *decide(input, ctx) {
    const current = yield* ctx.load.auth.ceremony.byId(input.ceremonyId);
    const subject = ctx.principal.subject;
    if (
      current === undefined ||
      current.kind !== 'register' ||
      current.usedAt !== undefined ||
      Temporal.Instant.compare(current.expiresAt, ctx.clock.now()) <= 0 ||
      current.subject !== subject ||
      current.linkId !== undefined ||
      current.userHandle === undefined
    ) {
      throw ceremonyInvalid();
    }
    const done = yield* finishRegistration(ctx, {
      ceremonyId: input.ceremonyId,
      ceremony: current,
      subject,
      credential: input.credential,
      addedBy: 'session',
      refused: 'passkey registration refused',
    });
    return { events: done.events, result: { credentialId: done.id } };
  },
});

type FinishPasskeyRegistrationPart = typeof finishPasskeyRegistrationDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface FinishPasskeyRegistration extends FinishPasskeyRegistrationPart {}
export const finishPasskeyRegistration: FinishPasskeyRegistration = finishPasskeyRegistrationDef;
