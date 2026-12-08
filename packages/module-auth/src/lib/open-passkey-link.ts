import {
  absentVerifier,
  type Gen,
  type OwnRow,
  parseToken,
  type ReadContext,
} from '@keelwerk/core';
import type { AuthBase } from '../base.ts';
import { linkInvalid } from '../errors/link-invalid.ts';
import { passkeyLinkPrefix } from './passkey-link-prefix.ts';

type Own = ReadContext<AuthBase>;
type LinkContext = Pick<Own, 'clock' | 'log' | 'secrets'> & {
  readonly load: { readonly auth: Own['load']['auth'] };
};

/**
 * The live link a token names: parsed with the prefix `pkl`, loaded by its public id, verified
 * against its verifier (an unknown id against `absentVerifier`, so it costs the same as a known
 * one), unused and unexpired. Any failure logs `passkey link refused` with the name of the failed
 * check and answers `auth.link_invalid`, the same for every cause. It never logs the token or its
 * public id.
 */
export function* openPasskeyLink(
  ctx: LinkContext,
  token: string,
): Gen<OwnRow<AuthBase, 'passkeyLink'>> {
  const refuse = (check: 'token' | 'used' | 'expired'): never => {
    ctx.log.info('passkey link refused', { check });
    throw linkInvalid();
  };
  const parsed = parseToken(token);
  if (parsed === undefined || parsed.prefix !== passkeyLinkPrefix) return refuse('token');
  const row = yield* ctx.load.auth.passkeyLink.one({ where: { publicId: parsed.publicId } });
  const verified = yield* ctx.secrets.verify(token, row?.tokenVerifier ?? absentVerifier);
  if (row === undefined || !verified) return refuse('token');
  if (row.usedAt !== undefined) return refuse('used');
  if (Temporal.Instant.compare(row.expiresAt, ctx.clock.now()) <= 0) return refuse('expired');
  return row;
}
