import { isSignatureKey, timingSafeEqual } from '@keelwerk/core/crypto';
import { encodeBase64Url } from '@keelwerk/core/wire';
import { checkAttestation } from './check-attestation.ts';
import type { Checked } from './checked.ts';
import { decodePasskeyMember } from './decode-passkey-member.ts';
import { maxPasskeys } from './max-passkeys.ts';
import type { PasskeyAlgorithm } from './passkey-algorithms.ts';
import { readAuthData } from './read-auth-data.ts';
import { readCbor } from './read-cbor.ts';
import { readClientData } from './read-client-data.ts';
import { readCoseKey } from './read-cose-key.ts';
import { sha256Bytes } from './sha256-bytes.ts';

type Transport = 'usb' | 'nfc' | 'ble' | 'internal' | 'hybrid' | 'smart-card';

const transportNames: readonly string[] = ['usb', 'nfc', 'ble', 'internal', 'hybrid', 'smart-card'];
const maxTransports = 6;
const maxIdLength = 1366;
const maxClientDataLength = 4096;
const maxAttestationLength = 16384;
const maxPublicKeyLength = 2048;
const userPresent = 0x01;
const userVerified = 0x04;
const backupEligible = 0x08;
const backedUp = 0x10;
const attestedFlag = 0x40;

function isTransport(name: string): name is Transport {
  return transportNames.includes(name);
}

function uuidOf(bytes: Uint8Array): string {
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

/** A browser's answer to a registration, reduced to what is read (WebAuthn's JSON form). */
export interface RegistrationCredential {
  readonly id: string;
  readonly rawId: string;
  readonly type: string;
  readonly response: {
    // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
    readonly clientDataJSON: string;
    readonly attestationObject: string;
    readonly transports?: readonly string[] | undefined;
  };
}

/** What a verified registration stores on the credential. */
export interface NewPasskey {
  /** The credential id as the browser sent it (base64url). */
  readonly passkeyId: string;
  /** Base64url of the COSE key's own bytes. */
  readonly publicKey: string;
  readonly algorithm: PasskeyAlgorithm;
  readonly signCount: number;
  /** Lower-case UUID text. */
  readonly aaguid: string;
  readonly transports: readonly Transport[];
  readonly backupEligible: boolean;
  readonly backedUp: boolean;
}

/**
 * The checks of WebAuthn 7.1 that a passkey registration needs, in order (the finish of 17.2.2): the
 * shape and encoding of the answer, the client data, the attestation object, the authenticator data
 * with its flags, the credential id and the COSE key, the attestation statement, a credential id not
 * registered before (`existing.taken`) and fewer than 25 live passkeys (`existing.live`). The first
 * failure answers its check name; nothing throws. The caller loads `existing` and the ceremony.
 */
export function verifyRegistration(
  ceremony: { readonly challenge: string; readonly rpId: string },
  relyingParty: { readonly origins: readonly string[] },
  credential: RegistrationCredential,
  existing: { readonly taken: boolean; readonly live: number },
): Checked<NewPasskey> {
  const { response } = credential;
  const given = response.transports ?? [];
  if (given.length > maxTransports || credential.type !== 'public-key') {
    return { ok: false, check: 'encoding' };
  }
  const rawId = decodePasskeyMember(credential.rawId, maxIdLength);
  const clientData = decodePasskeyMember(response.clientDataJSON, maxClientDataLength);
  const attestation = decodePasskeyMember(response.attestationObject, maxAttestationLength);
  if (!rawId.ok) return rawId;
  if (!clientData.ok) return clientData;
  if (!attestation.ok) return attestation;
  if (credential.id !== credential.rawId) return { ok: false, check: 'credentialId' };

  const client = readClientData(clientData.value, {
    type: 'webauthn.create',
    challenge: ceremony.challenge,
    origins: relyingParty.origins,
  });
  if (!client.ok) return client;
  const hash = sha256Bytes(clientData.value);

  const object = readCbor(attestation.value, 0);
  if (!object.ok) return object;
  const { item, end } = object.value;
  const fmt = item instanceof Map ? item.get('fmt') : undefined;
  const attStmt = item instanceof Map ? item.get('attStmt') : undefined;
  const authDataBytes = item instanceof Map ? item.get('authData') : undefined;
  if (
    end !== attestation.value.length ||
    !(item instanceof Map) ||
    item.size !== 3 ||
    typeof fmt !== 'string' ||
    !(attStmt instanceof Map) ||
    !(authDataBytes instanceof Uint8Array)
  ) {
    return { ok: false, check: 'cbor' };
  }

  const authData = readAuthData(authDataBytes);
  if (!authData.ok) return authData;
  const { rpIdHash, flags, signCount, attested } = authData.value;
  if (!timingSafeEqual(rpIdHash, sha256Bytes(ceremony.rpId)))
    return { ok: false, check: 'rpIdHash' };
  if ((flags & userPresent) === 0) return { ok: false, check: 'flags.up' };
  if ((flags & userVerified) === 0) return { ok: false, check: 'flags.uv' };
  if ((flags & backedUp) !== 0 && (flags & backupEligible) === 0) {
    return { ok: false, check: 'flags.bs' };
  }
  if ((flags & attestedFlag) === 0 || attested === undefined)
    return { ok: false, check: 'flags.at' };
  if (!timingSafeEqual(attested.credentialId, rawId.value))
    return { ok: false, check: 'credentialId' };

  const key = readCoseKey(attested.publicKeyItem);
  if (!key.ok) return key;
  if (!isSignatureKey(key.value.key)) return { ok: false, check: 'cose' };
  const kept = checkAttestation(fmt, attStmt, authDataBytes, hash, key.value);
  if (!kept.ok) return kept;
  const publicKey = encodeBase64Url(attested.publicKey);
  if (publicKey.length > maxPublicKeyLength) return { ok: false, check: 'cose' };
  if (existing.taken) return { ok: false, check: 'duplicate' };
  if (existing.live >= maxPasskeys) return { ok: false, check: 'tooMany' };

  return {
    ok: true,
    value: {
      passkeyId: credential.rawId,
      publicKey,
      algorithm: key.value.alg,
      signCount,
      aaguid: uuidOf(attested.aaguid),
      transports: [...new Set(given.filter(isTransport))],
      backupEligible: (flags & backupEligible) !== 0,
      backedUp: (flags & backedUp) !== 0,
    },
  };
}
