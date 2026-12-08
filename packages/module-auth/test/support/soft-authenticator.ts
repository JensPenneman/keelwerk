import { createHash, createPrivateKey, createPublicKey, type KeyObject, sign } from 'node:crypto';
import type { AssertionCredential } from '../../src/lib/read-assertion.ts';
import type { CborValue } from '../../src/lib/read-cbor.ts';
import type { RegistrationCredential } from '../../src/lib/verify-registration.ts';
import { encodeCbor } from './encode-cbor.ts';
import { softKeys } from './soft-keys.ts';

type Member =
  | 'id'
  | 'rawId'
  | 'clientDataJSON'
  | 'attestationObject'
  | 'authenticatorData'
  | 'signature'
  | 'userHandle';

type Jwk = Readonly<{
  x?: string | undefined;
  y?: string | undefined;
  n?: string | undefined;
  e?: string | undefined;
}>;

interface Pair {
  readonly privateKey: KeyObject;
  readonly jwk: Jwk;
}

const pairs = new Map<SoftAlgorithm, Pair>();
let created = 0;

function pairOf(algorithm: SoftAlgorithm): Pair {
  const known = pairs.get(algorithm);
  if (known !== undefined) return known;
  const privateKey = createPrivateKey({ key: softKeys[algorithm], format: 'jwk' });
  const pair = { privateKey, jwk: createPublicKey(privateKey).export({ format: 'jwk' }) };
  pairs.set(algorithm, pair);
  return pair;
}

const fromBase64Url = (text: string | undefined): Uint8Array =>
  new Uint8Array(Buffer.from(text ?? '', 'base64url'));

function coseKeyOf(algorithm: SoftAlgorithm, jwk: Jwk): Map<number | string, CborValue> {
  if (algorithm === 'Ed25519') {
    return new Map<number | string, CborValue>([
      [1, 1],
      [3, -8],
      [-1, 6],
      [-2, fromBase64Url(jwk.x)],
    ]);
  }
  if (algorithm === 'P-256') {
    return new Map<number | string, CborValue>([
      [1, 2],
      [3, -7],
      [-1, 1],
      [-2, fromBase64Url(jwk.x)],
      [-3, fromBase64Url(jwk.y)],
    ]);
  }
  return new Map<number | string, CborValue>([
    [1, 3],
    [3, -257],
    [-1, fromBase64Url(jwk.n)],
    [-2, fromBase64Url(jwk.e)],
  ]);
}

const sha256 = (data: string | Uint8Array): Uint8Array =>
  new Uint8Array(createHash('sha256').update(data).digest());
const join = (...parts: Uint8Array[]): Uint8Array =>
  Uint8Array.from(parts.flatMap((part) => [...part]));
const toBase64Url = (bytes: Uint8Array): string => Buffer.from(bytes).toString('base64url');

/** An authenticator data structure: the hash of the rpId, the flags, the counter, the attested data and a tail. */
function authDataOf(
  rpId: string,
  flags: number,
  counter: number,
  attested: Uint8Array,
  tail: Uint8Array | undefined,
): Uint8Array {
  return join(
    sha256(rpId),
    Uint8Array.of(
      flags,
      (counter >>> 24) & 255,
      (counter >>> 16) & 255,
      (counter >>> 8) & 255,
      counter & 255,
    ),
    attested,
    tail ?? new Uint8Array(0),
  );
}

/** The second text form of a base64url text: its last character with a spare bit set (the text must have spare bits). */
function secondForm(text: string): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
  const spare = text.length % 4 === 2 ? 1 : text.length % 4 === 3 ? 1 : 0;
  if (spare === 0) throw new Error('the text has no spare bits');
  const last = alphabet.indexOf(text.slice(-1));
  return text.slice(0, -1) + alphabet.charAt(last | spare);
}

/** Sends one member of an answer as padded text, or in the second text form of its bytes. */
function padMember(
  text: Partial<Record<Member, string>>,
  padding: { readonly member: Member; readonly form: 'padded' | 'spare' },
): void {
  const plain = text[padding.member];
  if (plain !== undefined) {
    text[padding.member] = padding.form === 'padded' ? `${plain}=` : secondForm(plain);
  }
}

/** The key a soft authenticator holds; RSA-1024 exists only to be refused. */
export type SoftAlgorithm = 'Ed25519' | 'P-256' | 'RSA-2048' | 'RSA-1024';

/** What a test changes in one answer; each member left out is the honest value. */
export interface SoftOverrides {
  readonly origin?: string;
  readonly type?: string;
  readonly challenge?: string;
  readonly crossOrigin?: boolean;
  readonly topOrigin?: string;
  readonly rpId?: string;
  readonly flags?: number;
  readonly signCount?: number;
  readonly credentialId?: Uint8Array;
  readonly id?: string;
  readonly rawId?: string;
  readonly alg?: number;
  readonly coseKey?: Uint8Array;
  readonly fmt?: string;
  readonly attStmt?: CborValue;
  readonly authDataTail?: Uint8Array;
  readonly attestationTail?: Uint8Array;
  readonly flipSignature?: boolean;
  /** A sign-in answer only: `null` leaves the user handle out, a text replaces it. */
  readonly userHandle?: string | null;
  /** A sign-in answer only: flips a counter bit after signing. */
  readonly tamperAuthData?: boolean;
  readonly transports?: readonly string[];
  /** Sends a member as padded text, or in the second text form of its bytes (a spare bit set). */
  readonly padding?: { readonly member: Member; readonly form: 'padded' | 'spare' };
}

/** A device that answers creation options like a browser with an authenticator does. */
export interface SoftAuthenticator {
  /** The user handle of the last options it answered. */
  readonly userHandle: string | undefined;
  /** The COSE key of its credential, as a map a test may change and encode again. */
  readonly coseKey: Map<number | string, CborValue>;
  readonly credentialId: Uint8Array;
  create(options: unknown, overrides?: SoftOverrides): RegistrationCredential;
  /** Answers sign-in options. The flags are those of the last `create` without attested data; the counter is `signCount`, 0 by default. */
  assert(options: unknown, overrides?: SoftOverrides): AssertionCredential;
}

/** A soft authenticator for tests: honest by default, and each member of its answer can be changed. */
export function softAuthenticator(
  algorithm: SoftAlgorithm,
  attestation: 'none' | 'packed' = 'none',
): SoftAuthenticator {
  const pair = pairOf(algorithm);
  created += 1;
  const credentialId = sha256(`soft authenticator ${created}`);
  const aaguid = sha256(`aaguid ${algorithm}`).slice(0, 16);
  const coseKey = coseKeyOf(algorithm, pair.jwk);
  let userHandle: string | undefined;
  let createdFlags = 0x45;
  return {
    get userHandle() {
      return userHandle;
    },
    coseKey,
    credentialId,
    create(options, overrides = {}) {
      const given = options as {
        readonly rp: { readonly id: string };
        readonly user: { readonly id: string };
        readonly challenge: string;
      };
      userHandle = given.user.id;
      const id = overrides.credentialId ?? credentialId;
      const counter = overrides.signCount ?? 0;
      const clientData = new TextEncoder().encode(
        JSON.stringify({
          type: overrides.type ?? 'webauthn.create',
          challenge: overrides.challenge ?? given.challenge,
          origin: overrides.origin ?? 'https://acme.example',
          crossOrigin: overrides.crossOrigin ?? false,
          ...(overrides.topOrigin === undefined ? {} : { topOrigin: overrides.topOrigin }),
        }),
      );
      const key =
        overrides.coseKey ??
        encodeCbor(new Map(coseKey).set(3, overrides.alg ?? coseKey.get(3) ?? 0));
      const flags = overrides.flags ?? 0x45;
      createdFlags = flags;
      const attested =
        (flags & 0x40) === 0
          ? new Uint8Array(0)
          : join(aaguid, Uint8Array.of(id.length >> 8, id.length & 255), id, key);
      const authData = authDataOf(
        overrides.rpId ?? given.rp.id,
        flags,
        counter,
        attested,
        overrides.authDataTail,
      );
      const signed = join(authData, sha256(clientData));
      const signature = sign(algorithm === 'Ed25519' ? null : 'sha256', signed, pair.privateKey);
      if (overrides.flipSignature === true)
        signature[signature.length - 1] = (signature[signature.length - 1] ?? 0) ^ 1;
      const statement =
        overrides.attStmt ??
        (attestation === 'packed'
          ? new Map<number | string, CborValue>([
              ['alg', Number(coseKey.get(3))],
              ['sig', new Uint8Array(signature)],
            ])
          : new Map<number | string, CborValue>());
      const object = join(
        encodeCbor(
          new Map<number | string, CborValue>([
            ['fmt', overrides.fmt ?? (attestation === 'packed' ? 'packed' : 'none')],
            ['attStmt', statement],
            ['authData', authData],
          ]),
        ),
        overrides.attestationTail ?? new Uint8Array(0),
      );
      const text: Partial<Record<Member, string>> = {
        id: toBase64Url(id),
        rawId: toBase64Url(id),
        // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
        clientDataJSON: toBase64Url(clientData),
        attestationObject: toBase64Url(object),
      };
      if (overrides.id !== undefined) text.id = overrides.id;
      if (overrides.rawId !== undefined) text.rawId = overrides.rawId;
      if (overrides.padding !== undefined) padMember(text, overrides.padding);
      return {
        id: text.id ?? '',
        rawId: text.rawId ?? '',
        type: 'public-key',
        response: {
          // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
          clientDataJSON: text.clientDataJSON ?? '',
          attestationObject: text.attestationObject ?? '',
          ...(overrides.transports === undefined ? {} : { transports: overrides.transports }),
        },
      };
    },
    assert(options, overrides = {}) {
      const given = options as { readonly rpId: string; readonly challenge: string };
      const id = overrides.credentialId ?? credentialId;
      const clientData = new TextEncoder().encode(
        JSON.stringify({
          type: overrides.type ?? 'webauthn.get',
          challenge: overrides.challenge ?? given.challenge,
          origin: overrides.origin ?? 'https://acme.example',
          crossOrigin: overrides.crossOrigin ?? false,
          ...(overrides.topOrigin === undefined ? {} : { topOrigin: overrides.topOrigin }),
        }),
      );
      const flags = overrides.flags ?? createdFlags & ~0x40;
      const attested =
        (flags & 0x40) === 0
          ? new Uint8Array(0)
          : join(
              aaguid,
              Uint8Array.of(id.length >> 8, id.length & 255),
              id,
              encodeCbor(new Map(coseKey)),
            );
      const authData = authDataOf(
        overrides.rpId ?? given.rpId,
        flags,
        overrides.signCount ?? 0,
        attested,
        overrides.authDataTail,
      );
      const signature = sign(
        algorithm === 'Ed25519' ? null : 'sha256',
        join(authData, sha256(clientData)),
        pair.privateKey,
      );
      if (overrides.flipSignature === true)
        signature[signature.length - 1] = (signature[signature.length - 1] ?? 0) ^ 1;
      // The last byte (the counter's, or the tail's) is changed after signing, so the signature no longer fits.
      if (overrides.tamperAuthData === true)
        authData[authData.length - 1] = (authData[authData.length - 1] ?? 0) ^ 1;
      const handle = overrides.userHandle === undefined ? userHandle : overrides.userHandle;
      const text: Partial<Record<Member, string>> = {
        id: overrides.id ?? toBase64Url(id),
        rawId: overrides.rawId ?? toBase64Url(id),
        // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
        clientDataJSON: toBase64Url(clientData),
        authenticatorData: toBase64Url(authData),
        signature: toBase64Url(signature),
        ...(handle === null || handle === undefined ? {} : { userHandle: handle }),
      };
      if (overrides.padding !== undefined) padMember(text, overrides.padding);
      return {
        id: text.id ?? '',
        rawId: text.rawId ?? '',
        type: 'public-key',
        response: {
          // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
          clientDataJSON: text.clientDataJSON ?? '',
          authenticatorData: text.authenticatorData ?? '',
          signature: text.signature ?? '',
          ...(text.userHandle === undefined ? {} : { userHandle: text.userHandle }),
        },
      };
    },
  };
}
