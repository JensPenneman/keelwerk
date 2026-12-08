import type { DecideContext, Gen, SubjectId, UpdateDraft } from '@keelwerk/core';
import type { AuthBase } from '../base.ts';
import { tooManyRecords } from '../errors/too-many-records.ts';

const pageSize = 1000;

type Own = DecideContext<AuthBase>;
type RetireContext = Pick<Own, 'clock'> & {
  readonly load: { readonly auth: Own['load']['auth'] };
  readonly write: { readonly auth: Own['write']['auth'] };
};

/**
 * The drafts that mark every unused, unexpired passkey link of a subject as used: a new link
 * makes the older ones worthless, so a subject has at most one live link (17.2.5).
 */
export function* retirePasskeyLinks(
  ctx: RetireContext,
  subject: SubjectId,
): Gen<readonly UpdateDraft[]> {
  const at = ctx.clock.now();
  const rows = yield* ctx.load.auth.passkeyLink.many({
    where: { subject, usedAt: { isNull: true }, expiresAt: { gt: at } },
    limit: pageSize,
  });
  if (rows.length >= pageSize) throw tooManyRecords();
  return rows.map((row) => ctx.write.auth.passkeyLink.update(row, { usedAt: at }));
}
