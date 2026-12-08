import type {
  CreateDraft,
  DecideContext,
  Gen,
  Id,
  OwnRow,
  SubjectId,
  UpdateDraft,
} from '@keelwerk/core';
import type { AuthBase } from '../base.ts';
import { credential } from '../entities/credential.ts';
import { ceremonyInvalid } from '../errors/ceremony-invalid.ts';
import { passkeyRefused } from '../errors/passkey-refused.ts';
import { tooManyRecords } from '../errors/too-many-records.ts';
import { livePasskeys } from './live-passkeys.ts';
import { type RegistrationCredential, verifyRegistration } from './verify-registration.ts';

/**
 * The common part of both finishes of a passkey registration (17.2.2, WebAuthn 7.1), after the
 * caller checked the ceremony and found whose it is: the relying party unchanged, then
 * `verifyRegistration` runs every check on the answer. A refused answer writes nothing and logs the
 * name of the failed check; the ceremony is burnt by the failure bucket of the admission rule. On
 * success the credential and the used ceremony are written in one unit, both at the versions read, so
 * two finishes of one ceremony cannot both commit.
 *
 * A start reuses the handle of a live passkey, so a ceremony that drew another one is refused when
 * none of the live passkeys carries its handle. Both finishes declare `isolation: 'serializable'`:
 * on PostgreSQL two finishes of one subject that read the same live passkeys cannot both commit, and
 * the repeat sees the other's passkey and answers `auth.too_many_records` at the limit, or
 * `auth.ceremony_invalid` when its handle differs. Rows written before that may carry two handles;
 * a ceremony that matches any live passkey's handle finishes.
 */
export function* finishRegistration(
  ctx: DecideContext<AuthBase>,
  given: {
    /** The input's spelling of the ceremony id, for the log line. */
    readonly ceremonyId: string;
    /** Checked by the caller: a register ceremony, unused, unexpired, with its user handle. */
    readonly ceremony: OwnRow<AuthBase, 'ceremony'>;
    readonly subject: SubjectId;
    readonly credential: RegistrationCredential;
    readonly addedBy: 'session' | 'link';
    readonly refused: 'passkey registration refused' | 'passkey link registration refused';
  },
): Gen<{
  readonly id: Id<'auth.credential'>;
  readonly events: readonly (CreateDraft | UpdateDraft)[];
}> {
  const { ceremony: current, subject } = given;
  const party = yield* ctx.load.auth.relyingParty.one({ where: { slot: 'tenant' } });
  if (party === undefined || party.rpId !== current.rpId) throw ceremonyInvalid();
  const taken = yield* ctx.load.auth.credential.exists({
    passkeyId: given.credential.rawId,
    kind: 'passkey',
  });
  const live = yield* livePasskeys(ctx, subject);
  if (live.length > 0 && !live.some((row) => row.userHandle === current.userHandle)) {
    throw ceremonyInvalid();
  }
  const checked = verifyRegistration(current, party, given.credential, {
    taken,
    live: live.length,
  });
  if (!checked.ok) {
    ctx.log.info(given.refused, { ceremonyId: given.ceremonyId, check: checked.check });
    throw checked.check === 'tooMany' ? tooManyRecords() : passkeyRefused();
  }
  const id = yield* ctx.newId(credential);
  return {
    id,
    events: [
      ctx.write.auth.credential.create({
        id,
        subject,
        kind: 'passkey',
        ...checked.value,
        userHandle: current.userHandle,
        rpId: current.rpId,
        addedBy: given.addedBy,
      }),
      ctx.write.auth.ceremony.update(current, { usedAt: ctx.clock.now() }),
    ],
  };
}
