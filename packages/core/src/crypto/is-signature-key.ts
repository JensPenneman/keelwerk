import { signaturePublicKey } from './signature-public-key.ts';
import type { SignatureKey } from './verify-signature.ts';

/**
 * Whether `key` (JWK members in base64url) is a usable public key: a P-256 point on the curve, an
 * RSA key of at least 2,048 bits. False, never a throw. For Ed25519 only the length of the key is
 * checked (node does not check the point), so an off-curve Ed25519 key passes here and never
 * verifies a signature.
 */
export function isSignatureKey(key: SignatureKey): boolean {
  return signaturePublicKey(key) !== undefined;
}
