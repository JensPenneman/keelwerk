import { verifySignature } from '@keelwerk/core/crypto';
import { describe, expect, it } from 'vitest';
import { checkAttestation } from '../src/lib/check-attestation.ts';
import { readAssertion } from '../src/lib/read-assertion.ts';
import { readAuthData } from '../src/lib/read-auth-data.ts';
import { readCbor } from '../src/lib/read-cbor.ts';
import { readCoseKey } from '../src/lib/read-cose-key.ts';
import { sha256Bytes } from '../src/lib/sha256-bytes.ts';
import { verifyAssertion } from '../src/lib/verify-assertion.ts';
import { verifyRegistration } from '../src/lib/verify-registration.ts';
import { webauthnVectors } from './support/webauthn-l3-vectors.ts';

const relyingParty = { origins: ['https://example.org'] };
const fresh = { taken: false, live: 0 };

const bytes = (hex: string): Uint8Array => new Uint8Array(Buffer.from(hex, 'hex'));
const base64Url = (hex: string): string => Buffer.from(hex, 'hex').toString('base64url');

function vector(number: string) {
  const found = webauthnVectors[number];
  if (found === undefined) throw new Error(`no vector ${number}`);
  return found;
}

function verify(number: string) {
  const found = vector(number);
  return verifyRegistration(
    { challenge: base64Url(found.challenge), rpId: 'example.org' },
    relyingParty,
    {
      id: base64Url(found.credentialId),
      rawId: base64Url(found.credentialId),
      type: 'public-key',
      response: {
        // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
        clientDataJSON: base64Url(found.clientData),
        attestationObject: base64Url(found.attestationObject),
      },
    },
    fresh,
  );
}

/** What our parsers read of a vector's attestation object. */
function parsed(number: string) {
  const object = readCbor(bytes(vector(number).attestationObject), 0);
  if (!object.ok || !(object.value.item instanceof Map)) throw new Error('attestation object');
  const authDataBytes = object.value.item.get('authData');
  if (!(authDataBytes instanceof Uint8Array)) throw new Error('authData');
  const authData = readAuthData(authDataBytes);
  if (!authData.ok || authData.value.attested === undefined) throw new Error('authData layout');
  const key = readCoseKey(authData.value.attested.publicKeyItem);
  if (!key.ok) throw new Error(`key ${key.check}`);
  return {
    statement: object.value.item.get('attStmt'),
    authDataBytes,
    authData: authData.value,
    key: key.value,
  };
}

function assertionVerifies(number: string, flipBit: boolean): boolean {
  const found = vector(number);
  const { key } = parsed(number);
  const signed = Uint8Array.from([
    ...bytes(found.assertionAuthenticatorData),
    ...sha256Bytes(bytes(found.assertionClientData)),
  ]);
  const signature = bytes(found.assertionSignature);
  if (flipBit) signature[signature.length - 1] = (signature[signature.length - 1] ?? 0) ^ 1;
  return verifySignature(key.algorithm, key.key, signed, signature);
}

/** The vector's sign-in against the credential its registration stores; the vectors carry no user handle, so both sides get one chosen value. */
function verifyAuthentication(number: string) {
  const found = vector(number);
  const stored = parsed(number);
  const userHandle = Buffer.from(new Uint8Array(32).fill(7)).toString('base64url');
  const clientData: { challenge: string } = JSON.parse(
    Buffer.from(found.assertionClientData, 'hex').toString('utf8'),
  );
  const read = readAssertion({
    id: base64Url(found.credentialId),
    rawId: base64Url(found.credentialId),
    type: 'public-key',
    response: {
      // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
      clientDataJSON: base64Url(found.assertionClientData),
      authenticatorData: base64Url(found.assertionAuthenticatorData),
      signature: base64Url(found.assertionSignature),
      userHandle,
    },
  });
  if (!read.ok) throw new Error(`assertion ${read.check}`);
  return verifyAssertion(
    { challenge: clientData.challenge, rpId: 'example.org' },
    relyingParty,
    {
      publicKey: Buffer.from(stored.authData.attested?.publicKey ?? []).toString('base64url'),
      backupEligible: (stored.authData.flags & 0x08) !== 0,
      signCount: 0,
      rpId: 'example.org',
      userHandle,
    },
    read.value,
  );
}

describe('the WebAuthn Level 3 test vectors', () => {
  it("16.3 is accepted with the vector's id, aaguid, key, flags and counter 0", () => {
    const found = vector('16.3');
    const result = verify('16.3');
    expect(result).toEqual({
      ok: true,
      value: {
        passkeyId: base64Url(found.credentialId),
        publicKey: base64Url(
          'a5010203262001215820eb151c8176b225cc651559fecf07af450fd85802046656b34c18f6cf193843c5225820927b8aa427a2be1b8834d233a2d34f61f13bfd44119c325d5896e183fee484f2',
        ),
        algorithm: -7,
        signCount: 0,
        aaguid: 'df850e09-db6a-fbdf-ab51-697791506cfc',
        transports: [],
        backupEligible: true,
        backedUp: true,
      },
    });
  });

  it('16.2 is refused at flags.uv, and its statement passes checkAttestation', () => {
    expect(verify('16.2')).toEqual({ ok: false, check: 'flags.uv' });
    const found = parsed('16.2');
    const hash = sha256Bytes(bytes(vector('16.2').clientData));
    expect(
      checkAttestation('none', found.statement as never, found.authDataBytes, hash, found.key),
    ).toEqual({
      ok: true,
      value: 'none',
    });
    expect(found.authData.signCount).toBe(0);
    expect(found.key.algorithm).toBe('ES256');
  });

  it('the assertion signatures of 16.2, 16.3, 16.10 and 16.11 verify, and fail with one bit flipped', () => {
    for (const number of ['16.2', '16.3', '16.10', '16.11']) {
      expect(assertionVerifies(number, false), number).toBe(true);
      expect(assertionVerifies(number, true), `${number} flipped`).toBe(false);
    }
    expect(parsed('16.10').key.algorithm).toBe('RS256');
    expect(parsed('16.11').key.algorithm).toBe('EdDSA');
  });

  it('16.4, 16.6, 16.7, 16.9, 16.10 and 16.11 are refused at the named checks', () => {
    const refusals: Readonly<Record<string, string>> = {
      '16.4': 'crossOrigin',
      '16.6': 'flags.uv',
      '16.7': 'attestation',
      '16.9': 'algorithm',
      '16.10': 'attestation',
      '16.11': 'flags.uv',
    };
    for (const [number, check] of Object.entries(refusals)) {
      expect(verify(number), number).toEqual({ ok: false, check });
    }
    expect(parsed('16.6').authData.attested?.credentialId.length).toBe(1023);
  });

  it('the sign-ins of 16.6 and 16.7 are accepted with counter 0, the others refused at the named checks', () => {
    const accepted = { ok: true, value: { signCount: 0, backedUp: false } };
    expect(verifyAuthentication('16.6')).toEqual(accepted);
    expect(verifyAuthentication('16.7')).toEqual(accepted);
    const refusals: Readonly<Record<string, string>> = {
      '16.2': 'flags.uv',
      '16.3': 'flags.uv',
      '16.10': 'flags.uv',
      '16.11': 'flags.uv',
      '16.4': 'crossOrigin',
    };
    for (const [number, check] of Object.entries(refusals)) {
      expect(verifyAuthentication(number), number).toEqual({ ok: false, check });
    }
  });
});
