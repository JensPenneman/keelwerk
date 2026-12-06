import type { DecideContext, Gen, OwnRow, SubjectId } from '@keelwerk/core';
import type { AuthBase } from '../base.ts';
import { maxPasskeys } from './max-passkeys.ts';

type Own = DecideContext<AuthBase>;
type PasskeyLoadContext = { readonly load: { readonly auth: Own['load']['auth'] } };
type CredentialRow = OwnRow<AuthBase, 'credential'>;

/**
 * The live passkeys of a subject: kind `passkey`, not revoked, and with both the credential id and
 * the public key present. A row whose sealed values read as absent (an erased subject's) counts as
 * none. One page of at most `maxPasskeys + 1` rows, enough to tell that the limit is reached.
 */
export function* livePasskeys(
  ctx: PasskeyLoadContext,
  subject: SubjectId,
): Gen<readonly CredentialRow[]> {
  const rows = yield* ctx.load.auth.credential.many({
    where: { subject, kind: 'passkey', revokedAt: { isNull: true } },
    limit: maxPasskeys + 1,
  });
  return rows.filter((row) => row.passkeyId !== undefined && row.publicKey !== undefined);
}
