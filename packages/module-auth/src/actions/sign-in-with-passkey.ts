import { defineCommand, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { ceremonyInvalid } from '../errors/ceremony-invalid.ts';
import { passkeyRefused } from '../errors/passkey-refused.ts';
import { unknownCredential } from '../errors/unknown-credential.ts';
import { base64urlPattern } from '../lib/base64url-pattern.ts';
import { checkSessionRate } from '../lib/check-session-rate.ts';
import type { PasskeyCheck } from '../lib/checked.ts';
import { clientDataChallenge } from '../lib/client-data-challenge.ts';
import { clientExtensionResults } from '../lib/client-extension-results.ts';
import { openPasskeySession } from '../lib/open-passkey-session.ts';
import { openSignInChallenge } from '../lib/open-sign-in-challenge.ts';
import { printableAsciiPattern } from '../lib/printable-ascii-pattern.ts';
import { readAssertion } from '../lib/read-assertion.ts';
import { sessionCookieName } from '../lib/session-cookie-name.ts';
import { verifyAssertion } from '../lib/verify-assertion.ts';

/**
 * Finishes a passkey sign-in (17.2.2, WebAuthn 7.2) and opens a session as a password login does:
 * the same token (shown once), cookie hint and per-credential cap. The start wrote no row, so the
 * ceremony is judged from the challenge in the client data: it must be this tenant's MAC over this
 * ceremony id and relying party id and must not be expired, and no ceremony row of this id may exist
 * (a used one). Anything else, also a missing key or unreadable client data, answers
 * `auth.ceremony_invalid`. Then the answer is read, the live passkey with its id is loaded (none,
 * whatever the reason, answers `auth.unknown_credential` so a browser can forget the passkey), and
 * `verifyAssertion` runs every check. A refused answer writes nothing and logs the name of the
 * failed check; the ceremony is burnt by the failure bucket of the admission rule. On success the
 * credential (counter, backup state, last use), the used ceremony and the new session are written in
 * one unit, each at the version read; the unit is serializable and the ceremony row is created under
 * the id, so two finishes of one ceremony cannot both commit. A session the caller presented is
 * revoked in the same unit. The browser's `clientExtensionResults` and `authenticatorAttachment` are
 * accepted and ignored.
 */
const signInWithPasskeyDef = defineCommand(authBase, {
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
            authenticatorData: field.string({ maxLength: 2048, pattern: base64urlPattern }),
            signature: field.string({ maxLength: 1024, pattern: base64urlPattern }),
            userHandle: field.string({ maxLength: 88, pattern: base64urlPattern }).optional(),
          }),
        ),
      }),
    ),
  }),
  output: shape({
    sessionToken: field.string(),
    sessionId: field.ref.own('session'),
    expiresAt: field.instant(),
    subject: field.subject(),
    credentialId: field.ref.own('credential'),
  }),
  shownOnce: ['sessionToken'],
  errors: [ceremonyInvalid, passkeyRefused, unknownCredential],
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
    const now = ctx.clock.now();
    const party = yield* ctx.load.auth.relyingParty.one({ where: { slot: 'tenant' } });
    if (party?.challengeKey === undefined) throw ceremonyInvalid();
    const key = yield* ctx.secrets.reveal(party.challengeKey, 'passkey sign-in challenge');
    const challenge = clientDataChallenge(input.credential.response.clientDataJSON);
    const expiresAt =
      challenge === undefined
        ? undefined
        : openSignInChallenge(key, input.ceremonyId, party.rpId, challenge);
    if (
      challenge === undefined ||
      expiresAt === undefined ||
      Temporal.Instant.compare(expiresAt, now) <= 0 ||
      (yield* ctx.load.auth.ceremony.byId(input.ceremonyId)) !== undefined
    ) {
      throw ceremonyInvalid();
    }
    const refuse = (check: PasskeyCheck | 'unknownCredential'): never => {
      ctx.log.info('passkey sign-in refused', { ceremonyId: input.ceremonyId, check });
      throw check === 'unknownCredential' ? unknownCredential() : passkeyRefused();
    };
    const read = readAssertion(input.credential);
    if (!read.ok) return refuse(read.check);
    const found = yield* ctx.load.auth.credential.one({
      where: { passkeyId: read.value.rawId, kind: 'passkey', revokedAt: { isNull: true } },
    });
    if (found === undefined || found.publicKey === undefined) return refuse('unknownCredential');
    const checked = verifyAssertion({ challenge, rpId: party.rpId }, party, found, read.value);
    if (!checked.ok) return refuse(checked.check);
    // After the proof and before any draft, as login does: the cap bounds what a sign-in appends.
    yield* checkSessionRate(ctx, found);
    const { signCount, backedUp } = checked.value;
    const opened = yield* openPasskeySession(ctx, found);
    return {
      events: [
        ...(signCount === found.signCount && backedUp === found.backedUp
          ? []
          : [ctx.write.auth.credential.update(found, { signCount, backedUp })]),
        ctx.write.auth.credential.loggedIn(found, { at: now }),
        ctx.write.auth.ceremony.create({
          id: input.ceremonyId,
          kind: 'signIn',
          challenge,
          rpId: party.rpId,
          expiresAt,
          usedAt: now,
        }),
        ...opened.events,
      ],
      result: { ...opened.result, subject: found.subject, credentialId: found.id },
    };
  },
});

type SignInWithPasskeyPart = typeof signInWithPasskeyDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface SignInWithPasskey extends SignInWithPasskeyPart {}
export const signInWithPasskey: SignInWithPasskey = signInWithPasskeyDef;
