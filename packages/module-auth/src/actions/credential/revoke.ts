import { defineCommand, field, shape } from '@keelwerk/core';
import { authBase } from '../../base.ts';
import { credential } from '../../entities/credential.ts';
import { lastCredential } from '../../errors/last-credential.ts';
import { reauthenticationRequired } from '../../errors/reauthentication-required.ts';
import { isRecentlyAuthenticated } from '../../lib/is-recently-authenticated.ts';

const pageSize = 50;

/**
 * Revokes a credential. A password goes as it always did. A passkey needs a sign-in within the last
 * `reauthenticateWithinMinutes` (`auth.reauthentication_required`), and never the last way to sign in
 * to the account: another live password or passkey of the subject must remain
 * (`auth.last_credential`); a passkey counts only while it is bound to the tenant's current relying
 * party, because one bound to an earlier rpId can never sign in again. The check loads the subject's
 * credentials inside the unit, which is serializable, so on PostgreSQL two removals of the last two
 * passkeys cannot both commit: the second to commit is repeated and answers `auth.last_credential`.
 * Revoking a passkey ends every session opened with it, the caller's own included (17.2.3).
 */
export const revoke = defineCommand(authBase, credential, {
  input: shape({ reason: field.string().optional() }),
  errors: [lastCredential, reauthenticationRequired],
  execution: 'sync',
  isolation: 'serializable',
  *decide(input, current, ctx) {
    if (current.kind === 'passkey') {
      if (!(yield* isRecentlyAuthenticated(ctx))) throw reauthenticationRequired();
      const party = yield* ctx.load.auth.relyingParty.one({ where: { slot: 'tenant' } });
      const live = yield* ctx.load.auth.credential.many({
        where: { subject: current.subject, revokedAt: { isNull: true } },
        limit: pageSize,
      });
      const others = live.filter(
        (row) =>
          row.id !== current.id &&
          (row.kind === 'password' ||
            (row.passkeyId !== undefined &&
              row.publicKey !== undefined &&
              row.rpId === party?.rpId)),
      );
      if (others.length === 0) throw lastCredential();
    }
    return [ctx.events.revoked({ at: ctx.clock.now(), reason: input.reason })];
  },
});
