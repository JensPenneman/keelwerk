import { describe, expect, it } from 'vitest';
import { readAssertion } from '../src/lib/read-assertion.ts';
import { readAuthData } from '../src/lib/read-auth-data.ts';
import { readCbor } from '../src/lib/read-cbor.ts';
import { verifyAssertion } from '../src/lib/verify-assertion.ts';
import { encodeCbor } from './support/encode-cbor.ts';
import { hostileClientData } from './support/hostile-inputs.ts';
import { checkAnswered, variants } from './support/malformed-inputs.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';
import { webauthnVectors } from './support/webauthn-l3-vectors.ts';

const base64Url = (value: Uint8Array): string => Buffer.from(value).toString('base64url');

/** The credential id and the COSE key a registration's attestation object holds. */
function attestedOf(attestation: Uint8Array): { credentialId: Uint8Array; coseKey: Uint8Array } {
  const object = readCbor(attestation, 0);
  const authData =
    object.ok && object.value.item instanceof Map ? object.value.item.get('authData') : undefined;
  const read = authData instanceof Uint8Array ? readAuthData(authData) : undefined;
  if (read === undefined || !read.ok || read.value.attested === undefined) {
    throw new Error('attestation object');
  }
  return { credentialId: read.value.attested.credentialId, coseKey: read.value.attested.publicKey };
}

describe('the passkey assertion parsers on malformed input (seeds 286 to 288)', () => {
  it('readAssertion and verifyAssertion survive every truncation, 1,000 seeded mutations and the hostile client data', () => {
    const userHandle = base64Url(new Uint8Array(32).fill(7));
    const hex = (text: string) => new Uint8Array(Buffer.from(text, 'hex'));
    interface Signed {
      readonly name: string;
      readonly challenge: string;
      readonly rpId: string;
      readonly origin: string;
      readonly publicKey: string;
      readonly backupEligible: boolean;
      readonly rawId: Uint8Array;
      readonly authData: Uint8Array;
      readonly clientData: Uint8Array;
      readonly signature: Uint8Array;
    }
    const signed: Signed[] = [];
    const options = {
      rp: { id: 'acme.example' },
      user: { id: userHandle },
      challenge: base64Url(new Uint8Array(32).fill(6)),
    };
    const device = softAuthenticator('Ed25519');
    device.create(options, {});
    const answer = device.assert({ rpId: 'acme.example', challenge: options.challenge }, {});
    const decode = (text: string) => new Uint8Array(Buffer.from(text, 'base64url'));
    signed.push({
      name: 'Ed25519',
      challenge: options.challenge,
      rpId: 'acme.example',
      origin: 'https://acme.example',
      publicKey: base64Url(encodeCbor(device.coseKey)),
      backupEligible: false,
      rawId: device.credentialId,
      authData: decode(answer.response.authenticatorData),
      clientData: decode(answer.response.clientDataJSON),
      signature: decode(answer.response.signature),
    });
    for (const number of ['16.6', '16.7']) {
      const vector = webauthnVectors[number];
      if (vector === undefined) throw new Error(number);
      const registered = attestedOf(hex(vector.attestationObject));
      const clientData = hex(vector.assertionClientData);
      const parsed: { challenge: string } = JSON.parse(new TextDecoder().decode(clientData));
      signed.push({
        name: number,
        challenge: parsed.challenge,
        rpId: 'example.org',
        origin: 'https://example.org',
        publicKey: base64Url(registered.coseKey),
        backupEligible: true,
        rawId: registered.credentialId,
        authData: hex(vector.assertionAuthenticatorData),
        clientData,
        signature: hex(vector.assertionSignature),
      });
    }
    const run = (
      source: Signed,
      parts: { authData?: Uint8Array; clientData?: Uint8Array; signature?: Uint8Array },
    ) => {
      const read = readAssertion({
        id: base64Url(source.rawId),
        rawId: base64Url(source.rawId),
        type: 'public-key',
        response: {
          // biome-ignore lint/style/useNamingConvention: the member name of WebAuthn's JSON form
          clientDataJSON: base64Url(parts.clientData ?? source.clientData),
          authenticatorData: base64Url(parts.authData ?? source.authData),
          signature: base64Url(parts.signature ?? source.signature),
          userHandle,
        },
      });
      if (!read.ok) return read;
      return verifyAssertion(
        { challenge: source.challenge, rpId: source.rpId },
        { origins: [source.origin] },
        {
          publicKey: source.publicKey,
          backupEligible: source.backupEligible,
          signCount: 0,
          rpId: source.rpId,
          userHandle,
        },
        read.value,
      );
    };
    const seeds = { authData: 286, clientData: 287, signature: 288 } as const;
    for (const source of signed) {
      expect(
        checkAnswered(() => run(source, {})),
        source.name,
      ).toBe('ok');
      for (const member of ['authData', 'clientData', 'signature'] as const) {
        const { truncated, mutated } = variants(source[member], seeds[member]);
        for (const cut of truncated)
          expect(
            checkAnswered(() => run(source, { [member]: cut })),
            `${source.name} ${member}`,
          ).not.toBe('ok');
        // A mutation that writes the byte it found changes nothing; every other one is refused.
        for (const changed of mutated.filter(
          (copy) => base64Url(copy) !== base64Url(source[member]),
        ))
          expect(
            checkAnswered(() => run(source, { [member]: changed })),
            `${source.name} ${member}`,
          ).not.toBe('ok');
      }
      for (const hostile of hostileClientData)
        expect(checkAnswered(() => run(source, { clientData: hostile }))).not.toBe('ok');
    }
  });
});
