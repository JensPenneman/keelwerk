import { describe, expect, it } from 'vitest';
import { readAuthData } from '../src/lib/read-auth-data.ts';
import { type CborValue, readCbor } from '../src/lib/read-cbor.ts';
import { readClientData } from '../src/lib/read-client-data.ts';
import { readCoseKey } from '../src/lib/read-cose-key.ts';
import { verifyRegistration } from '../src/lib/verify-registration.ts';
import { hostileCbor, hostileClientData } from './support/hostile-inputs.ts';
import { checkAnswered, variants } from './support/malformed-inputs.ts';
import { type SoftAlgorithm, softAuthenticator } from './support/soft-authenticator.ts';
import { frozenP256Packed } from './support/soft-keys.ts';
import { webauthnVectors } from './support/webauthn-l3-vectors.ts';

const base64Url = (value: Uint8Array): string => Buffer.from(value).toString('base64url');
interface Source {
  readonly name: string;
  readonly attestation: Uint8Array;
  readonly clientData: Uint8Array;
  readonly authData: Uint8Array;
  readonly coseKey: Uint8Array;
  readonly credentialId: Uint8Array;
  readonly challenge: string;
  readonly rpId: string;
  readonly origin: string;
}

function sourceOf(
  name: string,
  attestation: Uint8Array,
  clientData: Uint8Array,
  challenge: string,
  rpId: string,
  origin: string,
): Source {
  const object = readCbor(attestation, 0);
  const authData =
    object.ok && object.value.item instanceof Map ? object.value.item.get('authData') : undefined;
  const read = authData instanceof Uint8Array ? readAuthData(authData) : undefined;
  if (read === undefined || !read.ok || read.value.attested === undefined)
    throw new Error(`source ${name}`);
  return {
    name,
    attestation,
    clientData,
    authData: authData as Uint8Array,
    coseKey: read.value.attested.publicKey,
    credentialId: read.value.attested.credentialId,
    challenge,
    rpId,
    origin,
  };
}

function sources(): readonly Source[] {
  const found: Source[] = [];
  for (const number of ['16.2', '16.3', '16.10', '16.11']) {
    const vector = webauthnVectors[number];
    if (vector === undefined) throw new Error(number);
    const hex = (text: string) => new Uint8Array(Buffer.from(text, 'hex'));
    found.push(
      sourceOf(
        number,
        hex(vector.attestationObject),
        hex(vector.clientData),
        base64Url(hex(vector.challenge)),
        'example.org',
        'https://example.org',
      ),
    );
  }
  const options = {
    rp: { id: 'acme.example' },
    user: { id: base64Url(new Uint8Array(32).fill(5)) },
    challenge: base64Url(new Uint8Array(32).fill(6)),
  };
  for (const algorithm of ['Ed25519', 'P-256', 'RSA-2048'] as readonly SoftAlgorithm[]) {
    for (const attestation of ['none', 'packed'] as const) {
      const frozen = algorithm === 'P-256' && attestation === 'packed';
      const credential = softAuthenticator(algorithm, attestation).create(
        options,
        frozen
          ? {
              credentialId: frozenP256Packed.credentialId,
              attStmt: new Map<number | string, CborValue>([
                ['alg', -7],
                ['sig', frozenP256Packed.signature],
              ]),
            }
          : {},
      );
      const decode = (text: string) => new Uint8Array(Buffer.from(text, 'base64url'));
      found.push(
        sourceOf(
          `${algorithm} ${attestation}`,
          decode(credential.response.attestationObject),
          decode(credential.response.clientDataJSON),
          options.challenge,
          'acme.example',
          'https://acme.example',
        ),
      );
    }
  }
  return found;
}

describe('the passkey parsers on malformed input (seed 284)', () => {
  const all = sources();

  it('readCbor survives every truncation, 1,000 seeded mutations and the fixed hostile inputs', () => {
    for (const source of all) {
      const { truncated, mutated } = variants(source.attestation, 284);
      for (const cut of truncated)
        expect(
          checkAnswered(() => readCbor(cut, 0)),
          source.name,
        ).toBe('cbor');
      for (const changed of mutated) checkAnswered(() => readCbor(changed, 0));
    }
    for (const [name, hostile] of Object.entries(hostileCbor))
      expect(
        checkAnswered(() => readCbor(hostile, 0)),
        name,
      ).toBe('cbor');
  });

  it('readAuthData survives every truncation, 1,000 seeded mutations and the fixed hostile inputs', () => {
    for (const source of all) {
      const { truncated, mutated } = variants(source.authData, 284);
      for (const cut of truncated)
        expect(
          checkAnswered(() => readAuthData(cut)),
          source.name,
        ).not.toBe('ok');
      for (const changed of mutated) checkAnswered(() => readAuthData(changed));
      expect(checkAnswered(() => readAuthData(Uint8Array.from([...source.authData, 0])))).toBe(
        'authData',
      );
      for (const [name, hostile] of Object.entries(hostileCbor)) {
        expect(
          checkAnswered(() =>
            readAuthData(
              Uint8Array.from([
                ...source.authData.slice(0, 55 + (source.authData[54] ?? 0)), // the head and the credential id, then a hostile key
                ...hostile,
              ]),
            ),
          ),
          `${source.name} ${name}`,
        ).not.toBe('ok');
      }
    }
  });

  it('readCoseKey survives every truncation, 1,000 seeded mutations and the fixed hostile inputs', () => {
    const readKey = (value: Uint8Array) => {
      const item = readCbor(value, 0);
      return item.ok ? readCoseKey(item.value.item) : item;
    };
    for (const source of all) {
      const { truncated, mutated } = variants(source.coseKey, 284);
      for (const cut of truncated)
        expect(
          checkAnswered(() => readKey(cut)),
          source.name,
        ).not.toBe('ok');
      for (const changed of mutated) checkAnswered(() => readKey(changed));
    }
    for (const [name, hostile] of Object.entries(hostileCbor))
      expect(
        checkAnswered(() => readKey(hostile)),
        name,
      ).not.toBe('ok');
  });

  it('readClientData survives every truncation, 1,000 seeded mutations and the fixed hostile inputs', () => {
    for (const source of all) {
      const expected = {
        type: 'webauthn.create',
        challenge: source.challenge,
        origins: [source.origin],
      } as const;
      expect(readClientData(source.clientData, expected).ok, source.name).toBe(true);
      const { truncated, mutated } = variants(source.clientData, 284);
      for (const cut of truncated)
        expect(
          checkAnswered(() => readClientData(cut, expected)),
          source.name,
        ).not.toBe('ok');
      for (const changed of mutated) checkAnswered(() => readClientData(changed, expected));
      for (const hostile of hostileClientData)
        expect(checkAnswered(() => readClientData(hostile, expected))).not.toBe('ok');
    }
  });

  it('verifyRegistration survives every truncation, 1,000 seeded mutations and the fixed hostile inputs', () => {
    const run = (source: Source, attestation: Uint8Array, clientData: Uint8Array) =>
      verifyRegistration(
        { challenge: source.challenge, rpId: source.rpId },
        { origins: [source.origin] },
        {
          id: base64Url(source.credentialId),
          rawId: base64Url(source.credentialId),
          type: 'public-key',
          response: {
            // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
            clientDataJSON: base64Url(clientData),
            attestationObject: base64Url(attestation),
          },
        },
        { taken: false, live: 0 },
      );
    for (const source of all) {
      if (source.name.includes(' ')) {
        expect(checkAnswered(() => run(source, source.attestation, source.clientData))).toBe('ok');
      }
      const attestations = variants(source.attestation, 284);
      const clients = variants(source.clientData, 285);
      for (const cut of attestations.truncated)
        expect(
          checkAnswered(() => run(source, cut, source.clientData)),
          source.name,
        ).not.toBe('ok');
      for (const cut of clients.truncated)
        expect(
          checkAnswered(() => run(source, source.attestation, cut)),
          source.name,
        ).not.toBe('ok');
      for (const changed of attestations.mutated)
        checkAnswered(() => run(source, changed, source.clientData));
      for (const changed of clients.mutated)
        checkAnswered(() => run(source, source.attestation, changed));
      expect(
        checkAnswered(() =>
          run(source, Uint8Array.from([...source.attestation, 0]), source.clientData),
        ),
      ).toBe('cbor');
      for (const hostile of Object.values(hostileCbor))
        expect(checkAnswered(() => run(source, hostile, source.clientData))).toBe('cbor');
      for (const hostile of hostileClientData)
        expect(checkAnswered(() => run(source, source.attestation, hostile))).not.toBe('ok');
    }
  });
});
