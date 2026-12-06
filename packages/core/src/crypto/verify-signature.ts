import { createPublicKey, verify } from 'node:crypto';
import { isSignatureKey } from './is-signature-key.ts';

export type SignatureAlgorithm = 'EdDSA' | 'ES256' | 'RS256';

/** A public key as the members of a JSON Web Key (RFC 7517), each value base64url text. */
export type SignatureKey =
  | { readonly kty: 'OKP'; readonly crv: 'Ed25519'; readonly x: string }
  | { readonly kty: 'EC'; readonly crv: 'P-256'; readonly x: string; readonly y: string }
  | { readonly kty: 'RSA'; readonly n: string; readonly e: string };

/**
 * Whether `signature` is valid over `data` under `key` (JWK members in base64url). ES256 signatures
 * are DER, RS256 signatures PKCS #1 v1.5. The answer is false, never a throw, for a malformed or
 * off-curve key, an RSA modulus under 2,048 bits, a malformed signature or an algorithm that does
 * not fit the key.
 */
export function verifySignature(
  algorithm: SignatureAlgorithm,
  key: SignatureKey,
  data: Uint8Array,
  signature: Uint8Array,
): boolean {
  try {
    const wanted = algorithm === 'EdDSA' ? 'OKP' : algorithm === 'ES256' ? 'EC' : 'RSA';
    if (wanted !== key.kty || !isSignatureKey(key)) return false;
    const publicKey = createPublicKey({ key, format: 'jwk' });
    return verify(algorithm === 'EdDSA' ? null : 'sha256', data, publicKey, signature);
  } catch {
    return false;
  }
}
