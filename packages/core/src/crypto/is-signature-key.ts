import { createPublicKey } from 'node:crypto';
import type { SignatureKey } from './verify-signature.ts';

const minimumModulusBits = 2048;

/**
 * Whether `key` (JWK members in base64url) is a usable public key: a point on the curve, an Ed25519
 * key of the right length, an RSA key of at least 2,048 bits. False, never a throw.
 */
export function isSignatureKey(key: SignatureKey): boolean {
  try {
    const publicKey = createPublicKey({ key, format: 'jwk' });
    if (key.kty !== 'RSA') return true;
    const bits = publicKey.asymmetricKeyDetails?.modulusLength;
    return bits !== undefined && bits >= minimumModulusBits;
  } catch {
    return false;
  }
}
