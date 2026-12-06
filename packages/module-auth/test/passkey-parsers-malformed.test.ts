import { describe, expect, it } from 'vitest';
import type { Checked, PasskeyCheck } from '../src/lib/checked.ts';
import { readAuthData } from '../src/lib/read-auth-data.ts';
import { type CborValue, readCbor } from '../src/lib/read-cbor.ts';
import { readClientData } from '../src/lib/read-client-data.ts';
import { readCoseKey } from '../src/lib/read-cose-key.ts';
import { verifyRegistration } from '../src/lib/verify-registration.ts';
import { hostileCbor, hostileClientData } from './support/hostile-inputs.ts';
import { seededRandom } from './support/seeded-random.ts';
import { type SoftAlgorithm, softAuthenticator } from './support/soft-authenticator.ts';
import { frozenP256Packed } from './support/soft-keys.ts';
import { webauthnVectors } from './support/webauthn-l3-vectors.ts';

const checks: readonly string[] = [
  'clientData',
  'clientData.type',
  'challenge',
  'origin',
  'crossOrigin',
  'topOrigin',
  'authData',
  'rpIdHash',
  'flags.up',
  'flags.uv',
  'flags.bs',
  'flags.at',
  'credentialId',
  'cose',
  'algorithm',
  'attestation',
  'duplicate',
  'cbor',
  'encoding',
  'tooMany',
] satisfies readonly PasskeyCheck[];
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

/** Every truncation, and the seeded mutations: a bit flipped, a byte changed, inserted or deleted, a large length written. */
function variants(
  source: Uint8Array,
  seed: number,
): { readonly truncated: Uint8Array[]; readonly mutated: Uint8Array[] } {
  const random = seededRandom(seed);
  const below = (limit: number): number => Math.floor(random() * limit);
  const truncated = Array.from({ length: source.length }, (_, length) => source.slice(0, length));
  const mutated = Array.from({ length: 1000 }, () => {
    const copy = Array.from(source);
    const at = below(copy.length);
    const kind = below(5);
    if (kind === 0) copy[at] = (copy[at] ?? 0) ^ (1 << below(8));
    else if (kind === 1) copy[at] = below(256);
    else if (kind === 2) copy.splice(at, 0, below(256));
    else if (kind === 3) copy.splice(at, 1);
    else
      copy.splice(at, 4, 0x1b, ...[255, 255, 255, 255, 255, 255, 255, 255].slice(0, 1 + below(8)));
    return Uint8Array.from(copy);
  });
  return { truncated, mutated };
}

function answered(run: () => Checked<unknown>): string {
  const result = run();
  if (result.ok) return 'ok';
  expect(checks).toContain(result.check);
  return result.check;
}

describe('the passkey parsers on malformed input (seed 284)', () => {
  const all = sources();

  it('readCbor survives every truncation, 1,000 seeded mutations and the fixed hostile inputs', () => {
    for (const source of all) {
      const { truncated, mutated } = variants(source.attestation, 284);
      for (const cut of truncated)
        expect(
          answered(() => readCbor(cut, 0)),
          source.name,
        ).toBe('cbor');
      for (const changed of mutated) answered(() => readCbor(changed, 0));
    }
    for (const [name, hostile] of Object.entries(hostileCbor))
      expect(
        answered(() => readCbor(hostile, 0)),
        name,
      ).toBe('cbor');
  });

  it('readAuthData survives every truncation, 1,000 seeded mutations and the fixed hostile inputs', () => {
    for (const source of all) {
      const { truncated, mutated } = variants(source.authData, 284);
      for (const cut of truncated)
        expect(
          answered(() => readAuthData(cut)),
          source.name,
        ).not.toBe('ok');
      for (const changed of mutated) answered(() => readAuthData(changed));
      expect(answered(() => readAuthData(Uint8Array.from([...source.authData, 0])))).toBe(
        'authData',
      );
      for (const [name, hostile] of Object.entries(hostileCbor)) {
        expect(
          answered(() =>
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
          answered(() => readKey(cut)),
          source.name,
        ).not.toBe('ok');
      for (const changed of mutated) answered(() => readKey(changed));
    }
    for (const [name, hostile] of Object.entries(hostileCbor))
      expect(
        answered(() => readKey(hostile)),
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
          answered(() => readClientData(cut, expected)),
          source.name,
        ).not.toBe('ok');
      for (const changed of mutated) answered(() => readClientData(changed, expected));
      for (const hostile of hostileClientData)
        expect(answered(() => readClientData(hostile, expected))).not.toBe('ok');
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
        expect(answered(() => run(source, source.attestation, source.clientData))).toBe('ok');
      }
      const attestations = variants(source.attestation, 284);
      const clients = variants(source.clientData, 285);
      for (const cut of attestations.truncated)
        expect(
          answered(() => run(source, cut, source.clientData)),
          source.name,
        ).not.toBe('ok');
      for (const cut of clients.truncated)
        expect(
          answered(() => run(source, source.attestation, cut)),
          source.name,
        ).not.toBe('ok');
      for (const changed of attestations.mutated)
        answered(() => run(source, changed, source.clientData));
      for (const changed of clients.mutated)
        answered(() => run(source, source.attestation, changed));
      expect(
        answered(() => run(source, Uint8Array.from([...source.attestation, 0]), source.clientData)),
      ).toBe('cbor');
      for (const hostile of Object.values(hostileCbor))
        expect(answered(() => run(source, hostile, source.clientData))).toBe('cbor');
      for (const hostile of hostileClientData)
        expect(answered(() => run(source, source.attestation, hostile))).not.toBe('ok');
    }
  });
});
