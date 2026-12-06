import { generateKeyPairSync, sign } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { checkAttestation } from '../src/lib/check-attestation.ts';
import { decodePasskeyMember } from '../src/lib/decode-passkey-member.ts';
import { readAuthData } from '../src/lib/read-auth-data.ts';
import type { CborValue } from '../src/lib/read-cbor.ts';
import { readClientData } from '../src/lib/read-client-data.ts';
import { type CoseKey, readCoseKey } from '../src/lib/read-cose-key.ts';
import { encodeCbor } from './support/encode-cbor.ts';

const fill = (length: number, value: number): Uint8Array => new Uint8Array(length).fill(value);
const join = (...parts: Uint8Array[]): Uint8Array =>
  Uint8Array.from(parts.flatMap((part) => [...part]));
const text = (value: string): Uint8Array => new TextEncoder().encode(value);
const entries = (...pairs: [number | string, CborValue][]): Map<number | string, CborValue> =>
  new Map(pairs);

const es256Key = entries([1, 2], [3, -7], [-1, 1], [-2, fill(32, 1)], [-3, fill(32, 2)]);
const edKey = entries([1, 1], [3, -8], [-1, 6], [-2, fill(32, 3)]);
const rsaKey = (modulus: Uint8Array): Map<number | string, CborValue> =>
  entries([1, 3], [3, -257], [-1, modulus], [-2, Uint8Array.of(1, 0, 1)]);

/** An authenticator data: flags, counter, and the attested part when given. */
function authData(flags: number, counter: number, attested?: Uint8Array, tail?: Uint8Array) {
  const head = join(
    fill(32, 9),
    Uint8Array.of(
      flags,
      (counter >>> 24) & 255,
      (counter >>> 16) & 255,
      (counter >>> 8) & 255,
      counter & 255,
    ),
  );
  return join(head, attested ?? new Uint8Array(0), tail ?? new Uint8Array(0));
}

function attested(id: Uint8Array, key: Uint8Array, declared = id.length): Uint8Array {
  return join(fill(16, 7), Uint8Array.of(declared >> 8, declared & 255), id, key);
}

describe('readAuthData', () => {
  it('reads a registration and a 37-byte assertion layout and refuses each layout fault', () => {
    const key = encodeCbor(es256Key);
    const id = Uint8Array.of(1, 2, 3);
    const read = readAuthData(authData(0x45, 0xffffffff, attested(id, key)));
    expect(read.ok && read.value.signCount).toBe(4294967295);
    expect(read.ok && read.value.attested?.credentialId).toEqual(id);
    expect(read.ok && read.value.attested?.aaguid).toEqual(fill(16, 7));
    expect(read.ok && read.value.attested?.publicKey).toEqual(key);
    expect(read.ok && read.value.rpIdHash).toEqual(fill(32, 9));
    const assertion = readAuthData(authData(0x05, 7));
    expect(assertion.ok && assertion.value).toMatchObject({ flags: 5, signCount: 7 });
    const extensions = encodeCbor(entries(['credProps', true]));
    expect(readAuthData(authData(0xc5, 1, attested(id, key), extensions)).ok).toBe(true);
    expect(readAuthData(authData(0x85, 1, undefined, extensions)).ok).toBe(true);

    const refused = (data: Uint8Array) => {
      const result = readAuthData(data);
      return result.ok ? 'ok' : result.check;
    };
    expect(refused(fill(36, 0))).toBe('authData');
    expect(refused(authData(0x45, 0).subarray(0, 40))).toBe('authData');
    expect(refused(authData(0x45, 0, attested(id, key, 0)))).toBe('credentialId');
    expect(refused(authData(0x45, 0, attested(fill(1024, 1), key, 1024)))).toBe('credentialId');
    expect(refused(authData(0x45, 0, attested(fill(1023, 1), key, 1023)))).toBe('ok');
    expect(refused(authData(0x45, 0, attested(id, key, 9)))).toBe('authData');
    expect(refused(authData(0x45, 0, attested(id, Uint8Array.of(0xa1, 0x01))))).toBe('cbor');
    expect(refused(authData(0x45, 0, attested(id, key), Uint8Array.of(0)))).toBe('authData');
    expect(refused(authData(0x05, 0, undefined, Uint8Array.of(0)))).toBe('authData');
    expect(refused(authData(0x85, 0))).toBe('cbor');
    expect(refused(authData(0x85, 0, undefined, encodeCbor(5)))).toBe('authData');
    expect(refused(authData(0x85, 0, undefined, join(extensions, Uint8Array.of(0))))).toBe(
      'authData',
    );
  });
});

describe('readCoseKey', () => {
  it('reads the three key forms and refuses every other algorithm and key form', () => {
    expect(readCoseKey(es256Key)).toEqual({
      ok: true,
      value: {
        alg: -7,
        algorithm: 'ES256',
        key: {
          kty: 'EC',
          crv: 'P-256',
          x: 'AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQE',
          y: 'AgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgI',
        },
      },
    });
    expect(readCoseKey(edKey)).toMatchObject({ ok: true, value: { alg: -8, algorithm: 'EdDSA' } });
    const rsa = readCoseKey(rsaKey(fill(256, 5)));
    expect(rsa).toMatchObject({ ok: true, value: { alg: -257, algorithm: 'RS256' } });
    expect(rsa.ok && rsa.value.key).toMatchObject({ kty: 'RSA', e: 'AQAB' });
    expect(
      readCoseKey(
        entries(
          [1, 2],
          [3, -7],
          [-1, 1],
          [-2, fill(32, 1)],
          [-3, fill(32, 2)],
          [4, Uint8Array.of(9)],
        ),
      ).ok,
    ).toBe(true);

    const check = (value: CborValue) => {
      const result = readCoseKey(value);
      return result.ok ? 'ok' : result.check;
    };
    const without = (source: Map<number | string, CborValue>, label: number) => {
      const copy = new Map(source);
      copy.delete(label);
      return copy;
    };
    expect(check(entries([1, 2], [3, -35], [-1, 2], [-2, fill(48, 1)], [-3, fill(48, 1)]))).toBe(
      'algorithm',
    );
    expect(check(without(es256Key, 3))).toBe('algorithm');
    expect(check(new Map([...es256Key, [3, '-7']]))).toBe('algorithm');
    expect(check(new Map([...es256Key, [3, -8]]))).toBe('cose');
    expect(check([1, 2])).toBe('cose');
    expect(check(new Map([...es256Key, [1, 3]]))).toBe('cose');
    expect(check(new Map([...es256Key, [-1, 2]]))).toBe('cose');
    expect(check(new Map([...es256Key, [-2, fill(31, 1)]]))).toBe('cose');
    expect(check(without(es256Key, -3))).toBe('cose');
    expect(check(new Map([...edKey, [-1, 4]]))).toBe('cose');
    expect(check(new Map([...edKey, [-2, fill(33, 1)]]))).toBe('cose');
    expect(check(rsaKey(fill(255, 5)))).toBe('cose');
    expect(check(rsaKey(fill(512, 5)))).toBe('ok');
    expect(check(rsaKey(fill(513, 5)))).toBe('cose');
    expect(check(rsaKey(join(Uint8Array.of(0), fill(256, 5))))).toBe('cose');
    expect(check(new Map([...rsaKey(fill(256, 5)), [-2, Uint8Array.of(3)]]))).toBe('cose');
    expect(check(new Map([...rsaKey(fill(256, 5)), [1, 2]]))).toBe('cose');
  });
});

const challenge = 'Y2hhbGxlbmdl';
const expected = {
  type: 'webauthn.create',
  challenge,
  origins: ['https://example.org', 'https://app.example.org'],
} as const;
const clientData = (members: Record<string, unknown>): Uint8Array =>
  text(
    JSON.stringify({
      type: 'webauthn.create',
      challenge,
      origin: 'https://example.org',
      ...members,
    }),
  );

describe('readClientData', () => {
  it('accepts the expected members, ignores unknown ones and refuses each fault with its check name', () => {
    const check = (bytes: Uint8Array) => {
      const result = readClientData(bytes, expected);
      return result.ok ? 'ok' : result.check;
    };
    expect(check(clientData({}))).toBe('ok');
    expect(check(clientData({ origin: 'https://app.example.org' }))).toBe('ok');
    expect(check(clientData({ crossOrigin: false, extraData: 'x', other: { a: 1 } }))).toBe('ok');
    expect(check(join(Uint8Array.of(0xef, 0xbb, 0xbf), clientData({})))).toBe('ok');
    expect(check(clientData({ type: 'webauthn.get' }))).toBe('clientData.type');
    expect(check(clientData({ type: 1 }))).toBe('clientData.type');
    expect(check(clientData({ challenge: 'other' }))).toBe('challenge');
    expect(check(clientData({ challenge: 5 }))).toBe('challenge');
    expect(check(clientData({ origin: 'https://evil.example' }))).toBe('origin');
    expect(check(clientData({ origin: ['https://example.org'] }))).toBe('origin');
    expect(check(clientData({ crossOrigin: true }))).toBe('crossOrigin');
    expect(check(clientData({ crossOrigin: 'false' }))).toBe('crossOrigin');
    expect(check(clientData({ topOrigin: 'https://example.org' }))).toBe('topOrigin');
    expect(check(clientData({ topOrigin: null }))).toBe('topOrigin');
    expect(check(text('not json'))).toBe('clientData');
    expect(check(text('[1,2]'))).toBe('clientData');
    expect(check(text('null'))).toBe('clientData');
    expect(check(text('"text"'))).toBe('clientData');
    expect(check(Uint8Array.of(0x7b, 0xff, 0x7d))).toBe('clientData');
    expect(check(join(Uint8Array.of(0xef, 0xbb, 0xbf, 0xef, 0xbb, 0xbf), clientData({})))).toBe(
      'clientData',
    );
    expect(check(clientData({ padding: 'x'.repeat(3072) }))).toBe('clientData');
    expect(check(text('{"type":"webauthn.create","__proto__":{"type":"x"}}'))).toBe('challenge');
  });
});

describe('checkAttestation', () => {
  const pair = generateKeyPairSync('ec', { namedCurve: 'P-256' });
  const jwk = pair.publicKey.export({ format: 'jwk' });
  const read = readCoseKey(
    entries(
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, Buffer.from(jwk.x ?? '', 'base64url')],
      [-3, Buffer.from(jwk.y ?? '', 'base64url')],
    ),
  );
  if (!read.ok) throw new Error('the test key must read');
  const key: CoseKey = read.value;
  const data = fill(40, 3);
  const hash = fill(32, 4);
  const signature = sign('sha256', join(data, hash), pair.privateKey);
  const packed = (members: [string, CborValue][]) => entries(...members);
  const check = (fmt: string, statement: CborValue, signed = data) => {
    const result = checkAttestation(fmt, statement, signed, hash, key);
    return result.ok ? result.value : result.check;
  };

  it('accepts none and packed self, and refuses a non-empty none, x5c, ecdaaKeyId, a wrong alg and fido-u2f', () => {
    expect(check('none', new Map())).toBe('none');
    expect(
      check(
        'packed',
        packed([
          ['alg', -7],
          ['sig', signature],
        ]),
      ),
    ).toBe('packed');
    expect(check('none', packed([['alg', -7]]))).toBe('attestation');
    expect(check('none', [])).toBe('attestation');
    expect(
      check(
        'packed',
        packed([
          ['alg', -7],
          ['sig', signature],
          ['x5c', [Uint8Array.of(1)]],
        ]),
      ),
    ).toBe('attestation');
    expect(
      check(
        'packed',
        packed([
          ['alg', -7],
          ['sig', signature],
          ['ecdaaKeyId', Uint8Array.of(1)],
        ]),
      ),
    ).toBe('attestation');
    expect(
      check(
        'packed',
        packed([
          ['alg', -8],
          ['sig', signature],
        ]),
      ),
    ).toBe('attestation');
    expect(
      check(
        'packed',
        packed([
          ['alg', -7],
          ['sig', 'text'],
        ]),
      ),
    ).toBe('attestation');
    expect(
      check(
        'packed',
        packed([
          ['alg', -7],
          ['sig', signature],
        ]),
        fill(40, 4),
      ),
    ).toBe('attestation');
    expect(check('packed', new Map())).toBe('attestation');
    expect(
      check(
        'fido-u2f',
        packed([
          ['sig', signature],
          ['x5c', [Uint8Array.of(1)]],
        ]),
      ),
    ).toBe('attestation');
    expect(check('android-key', new Map())).toBe('attestation');
  });
});

describe('decodePasskeyMember', () => {
  it('refuses padding, a second text form, an empty value and a value past the limit', () => {
    expect(decodePasskeyMember('AQI', 10)).toEqual({ ok: true, value: Uint8Array.of(1, 2) });
    for (const refused of ['AQI=', 'AQJ', 'AR', 'A', '', 'AQ+/', 'AQ I']) {
      expect(decodePasskeyMember(refused, 100), refused).toEqual({ ok: false, check: 'encoding' });
    }
    expect(decodePasskeyMember('AQIDBAUG', 8).ok).toBe(true);
    expect(decodePasskeyMember('AQIDBAUG', 7)).toEqual({ ok: false, check: 'encoding' });
  });
});
