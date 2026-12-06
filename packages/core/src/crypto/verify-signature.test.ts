import { generateKeyPairSync, type KeyObject, sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { isSignatureKey, type SignatureKey, verifySignature } from './index.ts';

const data = new TextEncoder().encode('the signed bytes');

function keyOf(publicKey: KeyObject): SignatureKey {
  return publicKey.export({ format: 'jwk' }) as SignatureKey;
}

const ed25519 = generateKeyPairSync('ed25519');
const p256 = generateKeyPairSync('ec', { namedCurve: 'P-256' });
const rsa = generateKeyPairSync('rsa', { modulusLength: 2048 });

const edSignature = sign(null, data, ed25519.privateKey);
const esSignature = sign('sha256', data, p256.privateKey);
const rsSignature = sign('sha256', data, rsa.privateKey);

describe('verifySignature', () => {
  it('verifies Ed25519, P-256 and RSA-2048 signatures made by node:crypto', () => {
    expect(verifySignature('EdDSA', keyOf(ed25519.publicKey), data, edSignature)).toBe(true);
    expect(verifySignature('ES256', keyOf(p256.publicKey), data, esSignature)).toBe(true);
    expect(verifySignature('RS256', keyOf(rsa.publicKey), data, rsSignature)).toBe(true);
  });

  it('answers false for tampered data, a tampered signature and another key', () => {
    const other = generateKeyPairSync('ed25519');
    const key = keyOf(ed25519.publicKey);
    const flipped = Uint8Array.from(edSignature);
    flipped[0] = (flipped[0] ?? 0) ^ 1;
    expect(verifySignature('EdDSA', key, new TextEncoder().encode('other'), edSignature)).toBe(
      false,
    );
    expect(verifySignature('EdDSA', key, data, flipped)).toBe(false);
    expect(verifySignature('EdDSA', keyOf(other.publicKey), data, edSignature)).toBe(false);
  });

  it('answers false and never throws for an off-curve point, an RSA 1024 key, a garbage key and a garbage signature', () => {
    const point = keyOf(p256.publicKey);
    if (point.kty !== 'EC') throw new Error('expected an EC key');
    const offCurve: SignatureKey = { ...point, y: point.x };
    const small = generateKeyPairSync('rsa', { modulusLength: 1024 });
    const smallSignature = sign('sha256', data, small.privateKey);
    expect(verifySignature('ES256', offCurve, data, esSignature)).toBe(false);
    expect(verifySignature('RS256', keyOf(small.publicKey), data, smallSignature)).toBe(false);
    expect(verifySignature('RS256', { kty: 'RSA', n: '!', e: '' }, data, rsSignature)).toBe(false);
    expect(verifySignature('ES256', keyOf(p256.publicKey), data, new Uint8Array([1, 2, 3]))).toBe(
      false,
    );
    expect(verifySignature('EdDSA', keyOf(ed25519.publicKey), data, new Uint8Array(0))).toBe(false);
  });

  it('isSignatureKey accepts the three key kinds and refuses an off-curve point, a 1024-bit RSA key and garbage', () => {
    const point = keyOf(p256.publicKey);
    if (point.kty !== 'EC') throw new Error('expected an EC key');
    const small = generateKeyPairSync('rsa', { modulusLength: 1024 });
    expect(isSignatureKey(keyOf(ed25519.publicKey))).toBe(true);
    expect(isSignatureKey(point)).toBe(true);
    expect(isSignatureKey(keyOf(rsa.publicKey))).toBe(true);
    expect(isSignatureKey({ ...point, y: point.x })).toBe(false);
    expect(isSignatureKey(keyOf(small.publicKey))).toBe(false);
    expect(isSignatureKey({ kty: 'RSA', n: '!', e: '' })).toBe(false);
  });

  it('answers false when the algorithm does not fit the key', () => {
    expect(verifySignature('ES256', keyOf(ed25519.publicKey), data, edSignature)).toBe(false);
    expect(verifySignature('RS256', keyOf(p256.publicKey), data, esSignature)).toBe(false);
    expect(verifySignature('EdDSA', keyOf(rsa.publicKey), data, rsSignature)).toBe(false);
  });
});
