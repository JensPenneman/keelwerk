import { verifySignature } from '@keelwerk/core/crypto';
import type { Checked } from './checked.ts';
import type { CborValue } from './read-cbor.ts';
import type { CoseKey } from './read-cose-key.ts';

/**
 * The attestation statement of a registration (WebAuthn 7.1 step 21; ruling Q5). Format `none` needs
 * an empty statement. Format `packed` is taken as self attestation only: its `alg` is the new key's
 * own and its `sig` is that key's signature over the authenticator data followed by the client-data
 * hash; a statement with a certificate chain (`x5c`) or `ecdaaKeyId`, or any member beyond `alg` and
 * `sig`, is refused. Every other format is refused. No trust anchor is used. Refused as `attestation`.
 */
export function checkAttestation(
  fmt: string,
  attStmt: CborValue,
  authData: Uint8Array,
  hash: Uint8Array,
  key: CoseKey,
): Checked<'none' | 'packed'> {
  if (!(attStmt instanceof Map)) return { ok: false, check: 'attestation' };
  if (fmt === 'none') {
    return attStmt.size === 0 ? { ok: true, value: 'none' } : { ok: false, check: 'attestation' };
  }
  const sig = attStmt.get('sig');
  if (fmt !== 'packed' || attStmt.size !== 2 || attStmt.get('alg') !== key.alg) {
    return { ok: false, check: 'attestation' };
  }
  if (!(sig instanceof Uint8Array)) return { ok: false, check: 'attestation' };
  const signed = new Uint8Array(authData.length + hash.length);
  signed.set(authData, 0);
  signed.set(hash, authData.length);
  return verifySignature(key.algorithm, key.key, signed, sig)
    ? { ok: true, value: 'packed' }
    : { ok: false, check: 'attestation' };
}
