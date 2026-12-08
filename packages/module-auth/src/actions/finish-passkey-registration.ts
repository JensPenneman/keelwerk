import { defineCommand, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { credential } from '../entities/credential.ts';
import { ceremonyInvalid } from '../errors/ceremony-invalid.ts';
import { passkeyRefused } from '../errors/passkey-refused.ts';
import { tooManyRecords } from '../errors/too-many-records.ts';
import { base64urlPattern } from '../lib/base64url-pattern.ts';
import { clientExtensionResults } from '../lib/client-extension-results.ts';
import { livePasskeys } from '../lib/live-passkeys.ts';
import { printableAsciiPattern } from '../lib/printable-ascii-pattern.ts';
import { verifyRegistration } from '../lib/verify-registration.ts';

/**
 * Finishes the registration of a passkey (17.2.2, WebAuthn 7.1): the ceremony must be the caller's
 * own, unused and unexpired, and the relying party unchanged; then `verifyRegistration` runs every
 * check on the answer. A refused answer writes nothing and logs the name of the failed check; the
 * ceremony is burnt by the failure bucket of the admission rule. On success the credential and the
 * used ceremony are written in one unit, both at the versions read, so two finishes of one ceremony
 * cannot both commit. A ceremony whose user handle none of the subject's live passkeys carries is
 * refused as invalid. Registration stores no name for the passkey. The browser's
 * `clientExtensionResults`, `authenticatorAttachment` and the copies of the attestation in the
 * response are accepted and ignored.
 */
const finishPasskeyRegistrationDef = defineCommand(authBase, {
  input: shape({
    ceremonyId: field.ref.own('ceremony'),
    credential: field.json(
      shape({
        id: field.string({ maxLength: 1366, pattern: base64urlPattern }),
        rawId: field.string({ maxLength: 1366, pattern: base64urlPattern }),
        type: field.string({ maxLength: 32, pattern: printableAsciiPattern }),
        // The browser's own members, read by nothing: no extension is acted on.
        clientExtensionResults: field.json(clientExtensionResults).optional(),
        authenticatorAttachment: field
          .string({ maxLength: 32, pattern: printableAsciiPattern })
          .optional(),
        response: field.json(
          shape({
            // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
            clientDataJSON: field.string({ maxLength: 4096, pattern: base64urlPattern }),
            attestationObject: field.string({ maxLength: 16384, pattern: base64urlPattern }),
            // The convenience copies of the attestation that RegistrationResponseJSON adds; the
            // attestation object is the one source read.
            publicKey: field.string({ maxLength: 1024, pattern: base64urlPattern }).optional(),
            publicKeyAlgorithm: field.integer().optional(),
            authenticatorData: field
              .string({ maxLength: 16384, pattern: base64urlPattern })
              .optional(),
            transports: field
              .list(field.string({ maxLength: 32, pattern: printableAsciiPattern }))
              .optional(),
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
    // A start reuses the handle of a live passkey, so a ceremony that drew another one is refused
    // when none of the live passkeys carries its handle. Two finishes at the same moment on
    // PostgreSQL can leave two handles; a ceremony that matches either one still finishes.
    if (live.length > 0 && !live.some((row) => row.userHandle === current.userHandle)) {
      throw ceremonyInvalid();
    }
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
    const id = yield* ctx.newId(credential);
    return {
      events: [
        ctx.write.auth.credential.create({
          id,
          subject,
          kind: 'passkey',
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
