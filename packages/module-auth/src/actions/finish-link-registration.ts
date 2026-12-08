import { defineCommand, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { ceremonyInvalid } from '../errors/ceremony-invalid.ts';
import { linkInvalid } from '../errors/link-invalid.ts';
import { passkeyRefused } from '../errors/passkey-refused.ts';
import { tooManyRecords } from '../errors/too-many-records.ts';
import { finishRegistration } from '../lib/finish-registration.ts';
import { openPasskeySession } from '../lib/open-passkey-session.ts';
import { registrationCredential } from '../lib/registration-credential.ts';
import { sessionCookieName } from '../lib/session-cookie-name.ts';

/**
 * Finishes the registration of a passkey by an operator's link (17.2.2, 17.2.5) and signs the
 * person in. The ceremony must be a register ceremony made from a link, unused and unexpired, with its
 * user handle; its link must still be unused and unexpired (`auth.link_invalid`). Then
 * `finishRegistration` runs every check on the answer; a refusal writes nothing and logs the failed
 * check, and the ceremony is burnt by the failure bucket of the admission rule. On success the
 * credential (`addedBy: 'link'`), the used ceremony, the used link and the new session are written in
 * one unit, each at the version read, so two finishes on one link cannot both commit. The finish is
 * serializable, so the cap of 25 passkeys holds on PostgreSQL. No rate check on the session: a new
 * credential has none. A ceremony never outlives its link, so a finish at the link's expiry answers
 * `auth.ceremony_invalid`.
 */
const finishLinkRegistrationDef = defineCommand(authBase, {
  input: shape({
    ceremonyId: field.ref.own('ceremony'),
    credential: field.json(registrationCredential),
  }),
  output: shape({
    sessionToken: field.string(),
    sessionId: field.ref.own('session'),
    expiresAt: field.instant(),
    subject: field.subject(),
    credentialId: field.ref.own('credential'),
  }),
  shownOnce: ['sessionToken'],
  errors: [ceremonyInvalid, linkInvalid, passkeyRefused, tooManyRecords],
  auth: { public: true },
  execution: 'sync',
  isolation: 'serializable',
  hints: {
    http: {
      cookie: {
        set: { name: sessionCookieName, from: 'sessionToken', expiresFrom: 'expiresAt' },
        omitFromBody: ['sessionToken'],
      },
    },
  },
  *decide(input, ctx) {
    const current = yield* ctx.load.auth.ceremony.byId(input.ceremonyId);
    const now = ctx.clock.now();
    if (
      current === undefined ||
      current.kind !== 'register' ||
      current.usedAt !== undefined ||
      Temporal.Instant.compare(current.expiresAt, now) <= 0 ||
      current.linkId === undefined ||
      current.userHandle === undefined
    ) {
      throw ceremonyInvalid();
    }
    const link = yield* ctx.load.auth.passkeyLink.byId(current.linkId);
    if (
      link === undefined ||
      link.usedAt !== undefined ||
      Temporal.Instant.compare(link.expiresAt, now) <= 0
    ) {
      ctx.log.info('passkey link registration refused', {
        ceremonyId: input.ceremonyId,
        check: 'link',
      });
      throw linkInvalid();
    }
    const done = yield* finishRegistration(ctx, {
      ceremonyId: input.ceremonyId,
      ceremony: current,
      subject: link.subject,
      credential: input.credential,
      addedBy: 'link',
      refused: 'passkey link registration refused',
    });
    const opened = yield* openPasskeySession(ctx, { id: done.id, subject: link.subject });
    return {
      events: [
        ...done.events,
        ctx.write.auth.passkeyLink.update(link, { usedAt: now }),
        ...opened.events,
      ],
      result: { ...opened.result, subject: link.subject, credentialId: done.id },
    };
  },
});

type FinishLinkRegistrationPart = typeof finishLinkRegistrationDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface FinishLinkRegistration extends FinishLinkRegistrationPart {}
export const finishLinkRegistration: FinishLinkRegistration = finishLinkRegistrationDef;
