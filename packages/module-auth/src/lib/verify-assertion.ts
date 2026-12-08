import { timingSafeEqual, verifySignature } from '@keelwerk/core/crypto';
import { decodeBase64Url } from '@keelwerk/core/wire';
import type { Checked } from './checked.ts';
import type { Assertion } from './read-assertion.ts';
import { readAuthData } from './read-auth-data.ts';
import { readCbor } from './read-cbor.ts';
import { readClientData } from './read-client-data.ts';
import { readCoseKey } from './read-cose-key.ts';
import { sha256Bytes } from './sha256-bytes.ts';

const userPresent = 0x01;
const userVerified = 0x04;
const backupEligible = 0x08;
const backedUp = 0x10;

/** What a verified sign-in moves on the credential. */
export interface VerifiedAssertion {
  readonly signCount: number;
  readonly backedUp: boolean;
}

/**
 * The checks of WebAuthn 7.2 that a discoverable passkey sign-in needs, in order (the finish of
 * 17.2.2): the user handle and the relying party of the stored credential, the client data, the
 * authenticator data with its flags, the signature over the authenticator data followed by the hash
 * of the client data, and the signature counter. User verification is always required. The
 * authenticator data must also carry no attested credential data, which an authenticator never
 * sends in an assertion (a choice of this module, beyond 7.2). The first failure answers its check
 * name; nothing throws. The caller loads the ceremony, the relying party and the credential.
 */
export function verifyAssertion(
  ceremony: { readonly challenge: string; readonly rpId: string },
  relyingParty: { readonly origins: readonly string[] },
  credential: {
    readonly userHandle?: string | undefined;
    readonly rpId?: string | undefined;
    readonly publicKey?: string | undefined;
    readonly signCount?: number | undefined;
    readonly backupEligible?: boolean | undefined;
  },
  assertion: Assertion,
): Checked<VerifiedAssertion> {
  if (
    assertion.userHandle === undefined ||
    credential.userHandle === undefined ||
    !timingSafeEqual(assertion.userHandle, credential.userHandle)
  ) {
    return { ok: false, check: 'userHandle' };
  }
  if (credential.rpId !== ceremony.rpId) return { ok: false, check: 'rpIdHash' };

  const client = readClientData(assertion.clientData, {
    type: 'webauthn.get',
    challenge: ceremony.challenge,
    origins: relyingParty.origins,
  });
  if (!client.ok) return client;
  const hash = sha256Bytes(assertion.clientData);

  const authData = readAuthData(assertion.authData);
  if (!authData.ok) return authData;
  const { rpIdHash, flags, signCount, attested } = authData.value;
  if (!timingSafeEqual(rpIdHash, sha256Bytes(ceremony.rpId)))
    return { ok: false, check: 'rpIdHash' };
  if ((flags & userPresent) === 0) return { ok: false, check: 'flags.up' };
  if ((flags & userVerified) === 0) return { ok: false, check: 'flags.uv' };
  if ((flags & backedUp) !== 0 && (flags & backupEligible) === 0) {
    return { ok: false, check: 'flags.bs' };
  }
  if (((flags & backupEligible) !== 0) !== (credential.backupEligible === true)) {
    return { ok: false, check: 'flags.be' };
  }
  if (attested !== undefined) return { ok: false, check: 'flags.at' };

  const keyBytes =
    credential.publicKey === undefined ? undefined : decodeBase64Url(credential.publicKey);
  const item = keyBytes === undefined ? undefined : readCbor(keyBytes, 0);
  if (
    keyBytes === undefined ||
    item === undefined ||
    !item.ok ||
    item.value.end !== keyBytes.length
  ) {
    return { ok: false, check: 'cose' };
  }
  const key = readCoseKey(item.value.item);
  if (!key.ok) return { ok: false, check: 'cose' };
  const signed = Uint8Array.from([...assertion.authData, ...hash]);
  if (!verifySignature(key.value.algorithm, key.value.key, signed, assertion.signature)) {
    return { ok: false, check: 'signature' };
  }

  const stored = credential.signCount ?? 0;
  if ((signCount !== 0 || stored !== 0) && signCount <= stored) {
    return { ok: false, check: 'counter' };
  }
  return { ok: true, value: { signCount, backedUp: (flags & backedUp) !== 0 } };
}
