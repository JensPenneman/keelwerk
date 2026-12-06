import type { SignatureAlgorithm, SignatureKey } from '@keelwerk/core/crypto';
import { encodeBase64Url } from '@keelwerk/core/wire';
import type { Checked } from './checked.ts';
import type { PasskeyAlgorithm } from './passkey-algorithms.ts';
import type { CborValue } from './read-cbor.ts';

const algorithmLabel = 3;
const keyTypeLabel = 1;
const curveLabel = -1;
const modulusLabel = -1;
const xLabel = -2;
const exponentLabel = -2;
const yLabel = -3;
const coordinateLength = 32;
const minModulusLength = 256;
const maxModulusLength = 512;
const exponent = [1, 0, 1];
const edDsa = -8;
const es256 = -7;
const rs256 = -257;

function bytesOf(value: CborValue | undefined): Uint8Array | undefined {
  return value instanceof Uint8Array ? value : undefined;
}

function coordinate(value: CborValue | undefined): string | undefined {
  const bytes = bytesOf(value);
  return bytes?.length === coordinateLength ? encodeBase64Url(bytes) : undefined;
}

/** A passkey's public key: its COSE algorithm, the matching signature algorithm and the key as a JWK. */
export interface CoseKey {
  readonly alg: PasskeyAlgorithm;
  readonly algorithm: SignatureAlgorithm;
  readonly key: SignatureKey;
}

/**
 * Reads a COSE key (RFC 9053) of one of the three forms a passkey may have: Ed25519 (-8), P-256 with
 * ES256 (-7) and RSA with at least 2,048 and at most 4,096 bits and exponent 65,537 with RS256
 * (-257). Other members of the map are ignored. Refused as `algorithm` when the algorithm is none of
 * the three, and as `cose` for every other fault.
 */
export function readCoseKey(item: CborValue): Checked<CoseKey> {
  if (!(item instanceof Map)) return { ok: false, check: 'cose' };
  const alg = item.get(algorithmLabel);
  const keyType = item.get(keyTypeLabel);
  const curve = item.get(curveLabel);
  if (alg === edDsa) {
    const x = coordinate(item.get(xLabel));
    if (keyType !== 1 || curve !== 6 || x === undefined) return { ok: false, check: 'cose' };
    return { ok: true, value: { alg, algorithm: 'EdDSA', key: { kty: 'OKP', crv: 'Ed25519', x } } };
  }
  if (alg === es256) {
    const x = coordinate(item.get(xLabel));
    const y = coordinate(item.get(yLabel));
    if (keyType !== 2 || curve !== 1 || x === undefined || y === undefined) {
      return { ok: false, check: 'cose' };
    }
    return { ok: true, value: { alg, algorithm: 'ES256', key: { kty: 'EC', crv: 'P-256', x, y } } };
  }
  if (alg === rs256) {
    const modulus = bytesOf(item.get(modulusLabel));
    const publicExponent = bytesOf(item.get(exponentLabel));
    if (
      keyType !== 3 ||
      modulus === undefined ||
      modulus.length < minModulusLength ||
      modulus.length > maxModulusLength ||
      modulus[0] === 0 ||
      publicExponent?.length !== exponent.length ||
      !exponent.every((byte, index) => publicExponent[index] === byte)
    ) {
      return { ok: false, check: 'cose' };
    }
    const n = encodeBase64Url(modulus);
    const e = encodeBase64Url(publicExponent);
    return { ok: true, value: { alg, algorithm: 'RS256', key: { kty: 'RSA', n, e } } };
  }
  return { ok: false, check: 'algorithm' };
}
