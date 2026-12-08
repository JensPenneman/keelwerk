import type { CreateDraft, DecideContext, Gen, Id, ShapeValue, SubjectId } from '@keelwerk/core';
import { decodeBase64Url, encodeBase64Url } from '@keelwerk/core/wire';
import type { AuthBase } from '../base.ts';
import { ceremony } from '../entities/ceremony.ts';
import { passkeysNotConfigured } from '../errors/passkeys-not-configured.ts';
import { tooManyRecords } from '../errors/too-many-records.ts';
import { ceremonyMinutes } from './ceremony-minutes.ts';
import type { CreationOptions } from './creation-options.ts';
import { livePasskeys } from './live-passkeys.ts';
import { maxPasskeys } from './max-passkeys.ts';
import { passkeyAlgorithms } from './passkey-algorithms.ts';
import { sha256Bytes } from './sha256-bytes.ts';

const challengeBytes = 32;
const timeoutMs = ceremonyMinutes * 60_000;

type Own = DecideContext<AuthBase>;
type CeremonyContext = Pick<Own, 'clock' | 'newId' | 'random'> & {
  readonly load: { readonly auth: Own['load']['auth'] };
  readonly write: { readonly auth: Own['write']['auth'] };
};

/**
 * The start of a passkey registration for `subject`, shared by the signed-in start and the
 * operator's link start (17.2.2): the tenant's relying party, fewer than 25 live passkeys, then a
 * ceremony of five minutes (never longer than `link`, when the start belongs to one) and the options
 * for the browser. The options hold the credential ids to exclude, so the callers show them once.
 * All passkeys of a subject share one user handle, so an authenticator that holds one replaces it
 * instead of adding another; the handle is never the subject. A start reuses the handle of a live
 * passkey, or else of the subject's open registration ceremony of either path, and the finish
 * refuses a ceremony whose handle none of the live passkeys carries. Two starts that read at the same
 * moment, before either wrote, can still draw two handles; a finish passes only with a handle a live
 * passkey carries.
 *
 * The decision record keeps the answer of `ctx.random` in plain and the chain hash protects it from
 * erasure, so a handle that was only that answer could be read back after the subject is erased. A
 * new handle is therefore the SHA-256 of that answer followed by the 32 bytes of `handleNonce`, which
 * the caller draws from a cryptographic random source for every start and keeps nowhere. The nonce
 * is a plain input member (the input digest covers it, a re-decide with another nonce is refused)
 * and the start declares no trace of it. A constant or reused nonce lets the recorded random part
 * give the handle back. A handle that is reused ignores the nonce and draws nothing.
 */
export function* startRegistrationCeremony(
  ctx: CeremonyContext,
  subject: SubjectId,
  handleNonce: string,
  link: { readonly id: Id<'auth.passkeyLink'>; readonly expiresAt: Temporal.Instant } | undefined,
): Gen<{
  readonly events: readonly CreateDraft[];
  readonly result: {
    readonly ceremonyId: Id<'auth.ceremony'>;
    readonly options: ShapeValue<CreationOptions['fields'], 'auth', 'value'>;
  };
}> {
  const party = yield* ctx.load.auth.relyingParty.one({ where: { slot: 'tenant' } });
  if (party === undefined) throw passkeysNotConfigured();
  const live = yield* livePasskeys(ctx, subject);
  if (live.length >= maxPasskeys) throw tooManyRecords();
  const challenge = encodeBase64Url(yield* ctx.random(challengeBytes));
  let userHandle = live.find((row) => row.userHandle !== undefined)?.userHandle;
  if (userHandle === undefined) {
    // Two starts before the first finish share one handle, so both finishes keep to it.
    const open = yield* ctx.load.auth.ceremony.many({
      where: {
        subject,
        kind: 'register',
        usedAt: { isNull: true },
        expiresAt: { gt: ctx.clock.now() },
      },
      limit: 1,
    });
    userHandle = open[0]?.userHandle;
  }
  if (userHandle === undefined) {
    const nonce = decodeBase64Url(handleNonce);
    if (nonce?.length !== challengeBytes) throw new Error('handleNonce is not 32 bytes');
    const random = yield* ctx.random(challengeBytes);
    userHandle = encodeBase64Url(sha256Bytes(Uint8Array.from([...random, ...nonce])));
  }
  const id = yield* ctx.newId(ceremony);
  const own = ctx.clock.now().add({ minutes: ceremonyMinutes });
  const expiresAt =
    link === undefined || Temporal.Instant.compare(own, link.expiresAt) <= 0 ? own : link.expiresAt;
  return {
    events: [
      ctx.write.auth.ceremony.create({
        id,
        kind: 'register',
        subject,
        challenge,
        rpId: party.rpId,
        userHandle,
        ...(link === undefined ? {} : { linkId: link.id }),
        expiresAt,
      }),
    ],
    result: {
      ceremonyId: id,
      options: {
        rp: { id: party.rpId, name: party.name },
        user: { id: userHandle },
        challenge,
        pubKeyCredParams: passkeyAlgorithms.map((alg) => ({ type: 'public-key' as const, alg })),
        timeout: timeoutMs,
        excludeCredentials: live.flatMap((row) =>
          row.passkeyId === undefined || row.rpId !== party.rpId
            ? []
            : [
                {
                  id: row.passkeyId,
                  type: 'public-key' as const,
                  ...(row.transports === undefined ? {} : { transports: row.transports }),
                },
              ],
        ),
        authenticatorSelection: {
          residentKey: 'required' as const,
          requireResidentKey: true,
          userVerification: 'required' as const,
        },
        attestation: 'none' as const,
      },
    },
  };
}
