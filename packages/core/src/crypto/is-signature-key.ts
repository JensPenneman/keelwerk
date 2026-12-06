import { signaturePublicKey } from './signature-public-key.ts';
import type { SignatureKey } from './verify-signature.ts';

/**
 * Whether `key` (JWK members in base64url) is a usable public key: a point on the curve, an Ed25519
 * key of the right length, an RSA key of at least 2,048 bits. False, never a throw.
 */
export function isSignatureKey(key: SignatureKey): boolean {
  return signaturePublicKey(key) !== undefined;
}
