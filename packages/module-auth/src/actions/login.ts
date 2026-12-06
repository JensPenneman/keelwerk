import { defineCommand, field, shape } from '@keelwerk/core';
import { authBase } from '../base.ts';
import { session } from '../entities/session.ts';
import { invalidCredentials } from '../errors/invalid-credentials.ts';
import { checkSessionRate } from '../lib/check-session-rate.ts';
import { sessionCookieName } from '../lib/session-cookie-name.ts';
import { sessionExpiry } from '../lib/session-expiry.ts';
import { sessionTokenPrefix } from '../lib/session-token-prefix.ts';
import { verifierOrDummy } from '../lib/verifier-or-dummy.ts';

const saltBytes = 16;

/**
 * Checks a password and opens a session. The token is shown once: the receipt never keeps it
 * (S-97). An unknown identifier is verified against a dummy hash at the same cost (17.2.2).
 */
const loginDef = defineCommand(authBase, {
  input: shape({
    identifier: field.string({ format: 'email' }).personal(),
    password: field.secret(),
  }),
  output: shape({
    sessionToken: field.string(),
    sessionId: field.ref.own('session'),
    expiresAt: field.instant(),
  }),
  shownOnce: ['sessionToken'],
  errors: [invalidCredentials],
  auth: { public: true },
  execution: 'sync',
  hints: {
    http: {
      cookie: {
        set: { name: sessionCookieName, from: 'sessionToken', expiresFrom: 'expiresAt' },
        omitFromBody: ['sessionToken'],
      },
    },
    cli: { login: { tokenField: 'sessionToken' } },
  },
  *decide(input, ctx) {
    const found = yield* ctx.load.auth.credential.one({
      where: { identifier: input.identifier, kind: 'password', revokedAt: { isNull: true } },
    });
    const stored = found?.verifier;
    const ok = yield* ctx.compute.argon2idVerify(verifierOrDummy(stored), input.password);
    if (found === undefined || stored === undefined || !ok) throw invalidCredentials();
    // After the proof of the password and before any draft: the cap bounds what a login appends to the credential.
    yield* checkSessionRate(ctx, found);
    // The stored verifier is sealed text: the kernel opens it to compare the parameters (17.2.2).
    const rehashed = (yield* ctx.compute.argon2idNeedsRehash(stored))
      ? yield* ctx.compute.argon2idHash(input.password, yield* ctx.random(saltBytes))
      : undefined;
    const now = ctx.clock.now();
    const id = yield* ctx.newId(session);
    const token = yield* ctx.secrets.issue({ prefix: sessionTokenPrefix });
    const { idleExpiresAt, absoluteExpiresAt } = sessionExpiry(now, ctx.config);
    const userAgent = ctx.request.userAgent;
    const address = ctx.request.connection?.remote.address;
    return {
      events: [
        ctx.write.auth.session.create({
          id,
          subject: found.subject,
          credentialId: found.id,
          publicId: token.publicId,
          tokenVerifier: token.verifier,
          authenticatedAt: now,
          lastSeenAt: now,
          idleExpiresAt,
          absoluteExpiresAt,
          ...(userAgent === undefined ? {} : { userAgent }),
          ...(address === undefined ? {} : { address }),
        }),
        // One chain event for the login; a rehash adds the update of the verifier before it. The
        // event is no transient record, so the reaction that records the login on the profile is
        // queued from it.
        ...(rehashed === undefined
          ? []
          : [ctx.write.auth.credential.update(found, { verifier: rehashed })]),
        ctx.write.auth.credential.loggedIn(found, { at: now }),
      ],
      result: { sessionToken: token.plain, sessionId: id, expiresAt: idleExpiresAt },
    };
  },
});

type LoginPart = typeof loginDef;
/** The action's type, named once so the rules and the manifest do not repeat it. */
export interface Login extends LoginPart {}
export const login: Login = loginDef;
