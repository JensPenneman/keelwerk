import { createPublicKey, type KeyObject } from 'node:crypto';
import type { SignatureKey } from './verify-signature.ts';

const minimumModulusBits = 2048;

/**
 * The one place a JSON Web Key becomes a key object: undefined, never a throw, for a malformed or
 * off-curve key and for an RSA modulus under 2,048 bits.
 */
export function signaturePublicKey(key: SignatureKey): KeyObject | undefined {
  try {
    const publicKey = createPublicKey({ key, format: 'jwk' });
    if (key.kty !== 'RSA') return publicKey;
    const bits = publicKey.asymmetricKeyDetails?.modulusLength;
    return bits !== undefined && bits >= minimumModulusBits ? publicKey : undefined;
  } catch {
    return undefined;
  }
}
