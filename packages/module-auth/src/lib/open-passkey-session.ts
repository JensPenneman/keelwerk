import type { CreateDraft, DecideContext, Gen, Id, SubjectId, UpdateDraft } from '@keelwerk/core';
import type { AuthBase } from '../base.ts';
import { session } from '../entities/session.ts';
import { sessionExpiry } from './session-expiry.ts';
import { sessionTokenPrefix } from './session-token-prefix.ts';
import { signedInBySession } from './signed-in-by-session.ts';

/** What a passkey sign-in answers about the new session. */
export interface PasskeySession {
  readonly sessionToken: string;
  readonly sessionId: Id<'auth.session'>;
  readonly expiresAt: Temporal.Instant;
}

/**
 * The session a passkey sign-in opens, built as a password login builds it (17.2.3): a new token,
 * the idle and absolute expiry, the user agent and the address of the request. When the caller
 * presented a session of this module, that session is revoked in the same unit, because the browser's
 * cookie is replaced by the new one. It checks no rate and writes no credential row: the caller does
 * both, so a credential created in the same unit can use it too.
 */
export function* openPasskeySession(
  ctx: DecideContext<AuthBase>,
  credential: { readonly id: Id<'auth.credential'>; readonly subject: SubjectId },
): Gen<{
  readonly events: readonly (CreateDraft | UpdateDraft)[];
  readonly result: PasskeySession;
}> {
  const now = ctx.clock.now();
  const id = yield* ctx.newId(session);
  const token = yield* ctx.secrets.issue({ prefix: sessionTokenPrefix });
  const { idleExpiresAt, absoluteExpiresAt } = sessionExpiry(now, ctx.config);
  const userAgent = ctx.request.userAgent;
  const address = ctx.request.connection?.remote.address;
  const presented = signedInBySession(ctx.principal) ? ctx.principal.ref?.sessionId : undefined;
  return {
    events: [
      ctx.write.auth.session.create({
        id,
        subject: credential.subject,
        credentialId: credential.id,
        publicId: token.publicId,
        tokenVerifier: token.verifier,
        authenticatedAt: now,
        lastSeenAt: now,
        idleExpiresAt,
        absoluteExpiresAt,
        ...(userAgent === undefined ? {} : { userAgent }),
        ...(address === undefined ? {} : { address }),
      }),
      ...(presented === undefined
        ? []
        : [ctx.write.auth.session.update(presented, { revokedAt: now })]),
    ],
    result: { sessionToken: token.plain, sessionId: id, expiresAt: idleExpiresAt },
  };
}
