import type { Checked } from './checked.ts';
import { type CborValue, readCbor } from './read-cbor.ts';

const rpIdHashEnd = 32;
const flagsAt = 32;
const signCountAt = 33;
const fixedLength = 37;
const aaguidLength = 16;
const attestedHeadLength = aaguidLength + 2;
const maxCredentialIdLength = 1023;
const attestedFlag = 0x40;
const extensionsFlag = 0x80;

function byteAt(bytes: Uint8Array, at: number): number {
  return bytes[at] ?? 0;
}

/** The attested credential data of a registration. */
interface AttestedCredential {
  readonly aaguid: Uint8Array;
  readonly credentialId: Uint8Array;
  /** The COSE key's own bytes, as the authenticator sent them. */
  readonly publicKey: Uint8Array;
  readonly publicKeyItem: CborValue;
}

/** The members of an authenticator data structure (WebAuthn 6.1). */
export interface AuthData {
  readonly rpIdHash: Uint8Array;
  readonly flags: number;
  readonly signCount: number;
  readonly attested?: AttestedCredential | undefined;
}

/**
 * Reads the layout of an authenticator data structure by offsets, each checked against the length
 * first: 37 bytes, then, when the attested-data flag is set, the aaguid, the credential id and the
 * COSE key, then, when the extensions flag is set, exactly one CBOR map, and nothing after. Flags
 * are read, not judged: the callers judge them. Refused as `authData`, `credentialId` or `cbor`.
 */
export function readAuthData(bytes: Uint8Array): Checked<AuthData> {
  if (bytes.length < fixedLength) return { ok: false, check: 'authData' };
  const flags = byteAt(bytes, flagsAt);
  const signCount =
    ((byteAt(bytes, signCountAt) << 24) |
      (byteAt(bytes, signCountAt + 1) << 16) |
      (byteAt(bytes, signCountAt + 2) << 8) |
      byteAt(bytes, signCountAt + 3)) >>>
    0;
  let end = fixedLength;
  let attested: AttestedCredential | undefined;
  if ((flags & attestedFlag) !== 0) {
    if (bytes.length < fixedLength + attestedHeadLength) return { ok: false, check: 'authData' };
    const lengthAt = fixedLength + aaguidLength;
    const idLength = (byteAt(bytes, lengthAt) << 8) | byteAt(bytes, lengthAt + 1);
    if (idLength < 1 || idLength > maxCredentialIdLength)
      return { ok: false, check: 'credentialId' };
    const keyAt = fixedLength + attestedHeadLength + idLength;
    if (bytes.length < keyAt) return { ok: false, check: 'authData' };
    const key = readCbor(bytes, keyAt);
    if (!key.ok) return key;
    attested = {
      aaguid: bytes.slice(fixedLength, lengthAt),
      credentialId: bytes.slice(keyAt - idLength, keyAt),
      publicKey: bytes.slice(keyAt, key.value.end),
      publicKeyItem: key.value.item,
    };
    end = key.value.end;
  }
  if ((flags & extensionsFlag) !== 0) {
    const extensions = readCbor(bytes, end);
    if (!extensions.ok) return extensions;
    if (!(extensions.value.item instanceof Map)) return { ok: false, check: 'authData' };
    end = extensions.value.end;
  }
  if (end !== bytes.length) return { ok: false, check: 'authData' };
  return {
    ok: true,
    value: { rpIdHash: bytes.slice(0, rpIdHashEnd), flags, signCount, attested },
  };
}
