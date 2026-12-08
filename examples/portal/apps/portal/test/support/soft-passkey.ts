import { createHash, createPrivateKey, sign } from 'node:crypto';

// A fixed Ed25519 test key (the same as module-auth's soft authenticator): it secures nothing.
const testKey = {
  kty: 'OKP',
  crv: 'Ed25519',
  x: '9ddw9EGDxi_vZtS9cYRUyCbb_DJH7y8vLuQ7FQuyCLo',
  d: '21eEzNWmXnBo4fmJkWyfNKLyWbk6cu4veaTmX50hBOU',
} as const;
const credentialId = new Uint8Array(32).fill(0x2a);
const aaguid = new Uint8Array(16);
const noCounter = new Uint8Array(4);

const sha256 = (data: string | Uint8Array): Uint8Array =>
  new Uint8Array(createHash('sha256').update(data).digest());
const join = (...parts: Uint8Array[]): Uint8Array =>
  Uint8Array.from(parts.flatMap((part) => [...part]));
const text = (value: string): Uint8Array => new TextEncoder().encode(value);
const base64Url = (bytes: Uint8Array): string => Buffer.from(bytes).toString('base64url');

/** The COSE key of the test key: a map of four members with the algorithm EdDSA, the curve Ed25519 and the key. */
const coseKey = join(
  Uint8Array.of(0xa4, 0x01, 0x01, 0x03, 0x27, 0x20, 0x06, 0x21, 0x58, 0x20),
  new Uint8Array(Buffer.from(testKey.x, 'base64url')),
);

/** A device that answers the options of a passkey registration and a sign-in, as a browser with an authenticator does. */
export interface SoftPasskey {
  register(options: unknown, origin: string): unknown;
  assert(options: unknown, origin: string): unknown;
}

/** A soft passkey with the fixed test key: an Ed25519 credential, as a platform authenticator would create. */
export function softPasskey(): SoftPasskey {
  const privateKey = createPrivateKey({ key: testKey, format: 'jwk' });
  let userHandle: string | undefined;
  return {
    register(options, origin) {
      const given = options as {
        readonly rp: { readonly id: string };
        readonly user: { readonly id: string };
        readonly challenge: string;
      };
      userHandle = given.user.id;
      const clientData = text(
        JSON.stringify({
          type: 'webauthn.create',
          challenge: given.challenge,
          origin,
          crossOrigin: false,
        }),
      );
      // The hash of the rpId, user present, user verified and attested data (0x45), a counter of 0,
      // the aaguid, the length of the credential id, the id and the key.
      const authData = join(
        sha256(given.rp.id),
        Uint8Array.of(0x45),
        noCounter,
        aaguid,
        Uint8Array.of(0, credentialId.length),
        credentialId,
        coseKey,
      );
      // The attestation object `{ fmt: 'none', attStmt: {}, authData }` in CBOR.
      const attestationObject = join(
        Uint8Array.of(0xa3),
        Uint8Array.of(0x63),
        text('fmt'),
        Uint8Array.of(0x64),
        text('none'),
        Uint8Array.of(0x67),
        text('attStmt'),
        Uint8Array.of(0xa0),
        Uint8Array.of(0x68),
        text('authData'),
        Uint8Array.of(0x58, authData.length),
        authData,
      );
      return {
        id: base64Url(credentialId),
        rawId: base64Url(credentialId),
        type: 'public-key',
        response: {
          // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
          clientDataJSON: base64Url(clientData),
          attestationObject: base64Url(attestationObject),
        },
      };
    },
    assert(options, origin) {
      const given = options as { readonly rpId: string; readonly challenge: string };
      const clientData = text(
        JSON.stringify({
          type: 'webauthn.get',
          challenge: given.challenge,
          origin,
          crossOrigin: false,
        }),
      );
      // User present and user verified (0x05) and a counter of 0, as a synced passkey sends.
      const authData = join(sha256(given.rpId), Uint8Array.of(0x05), noCounter);
      const signature = sign(null, join(authData, sha256(clientData)), privateKey);
      return {
        id: base64Url(credentialId),
        rawId: base64Url(credentialId),
        type: 'public-key',
        response: {
          // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
          clientDataJSON: base64Url(clientData),
          authenticatorData: base64Url(authData),
          signature: base64Url(signature),
          ...(userHandle === undefined ? {} : { userHandle }),
        },
      };
    },
  };
}
