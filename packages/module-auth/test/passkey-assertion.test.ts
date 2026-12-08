import { describe, expect, it } from 'vitest';
import type { PasskeyCheck } from '../src/lib/checked.ts';
import { readAssertion } from '../src/lib/read-assertion.ts';
import { verifyAssertion } from '../src/lib/verify-assertion.ts';
import { encodeCbor } from './support/encode-cbor.ts';
import {
  type SoftAlgorithm,
  type SoftOverrides,
  softAuthenticator,
} from './support/soft-authenticator.ts';

const rpId = 'example.org';
const origin = 'https://example.org';
const challenge = Buffer.from(new Uint8Array(32).fill(5)).toString('base64url');
const handle = Buffer.from(new Uint8Array(32).fill(3)).toString('base64url');
const otherHandle = Buffer.from(new Uint8Array(32).fill(4)).toString('base64url');
const options = { challenge, rpId };
const party = { origins: [origin] };

interface Stored {
  readonly signCount?: number;
  readonly backupEligible?: boolean;
  readonly rpId?: string;
  readonly userHandle?: string;
}

/** Answers a sign-in with a device that registered with `created` flags, and checks it against the stored credential. */
function run(
  overrides: SoftOverrides = {},
  stored: Stored = {},
  algorithm: SoftAlgorithm = 'Ed25519',
  created = 0x45,
) {
  const device = softAuthenticator(algorithm);
  device.create({ rp: { id: rpId }, user: { id: handle }, challenge }, { flags: created, origin });
  const read = readAssertion(device.assert(options, { origin, ...overrides }));
  if (!read.ok) return read;
  return verifyAssertion(
    { challenge, rpId },
    party,
    {
      publicKey: Buffer.from(encodeCbor(device.coseKey)).toString('base64url'),
      userHandle: handle,
      rpId,
      signCount: 0,
      backupEligible: false,
      ...stored,
    },
    read.value,
  );
}

const refusals: readonly {
  readonly name: string;
  readonly check: PasskeyCheck;
  readonly overrides?: SoftOverrides;
  readonly stored?: Stored;
}[] = [
  {
    name: 'padding on rawId',
    check: 'encoding',
    overrides: { padding: { member: 'rawId', form: 'padded' } },
  },
  {
    name: 'a second text form of rawId',
    check: 'encoding',
    overrides: { padding: { member: 'rawId', form: 'spare' } },
  },
  {
    name: 'padding on clientDataJSON',
    check: 'encoding',
    overrides: { padding: { member: 'clientDataJSON', form: 'padded' } },
  },
  {
    name: 'padding on authenticatorData',
    check: 'encoding',
    overrides: { padding: { member: 'authenticatorData', form: 'padded' } },
  },
  {
    name: 'padding on the signature',
    check: 'encoding',
    overrides: { padding: { member: 'signature', form: 'padded' } },
  },
  {
    name: 'padding on the user handle',
    check: 'encoding',
    overrides: { padding: { member: 'userHandle', form: 'padded' } },
  },
  {
    name: 'a second text form of the user handle',
    check: 'encoding',
    overrides: { padding: { member: 'userHandle', form: 'spare' } },
  },
  { name: 'an id unlike rawId', check: 'credentialId', overrides: { id: challenge } },
  { name: 'no user handle', check: 'userHandle', overrides: { userHandle: null } },
  { name: 'another user handle', check: 'userHandle', overrides: { userHandle: otherHandle } },
  { name: 'another stored rpId', check: 'rpIdHash', stored: { rpId: 'other.example' } },
  { name: 'another rpIdHash', check: 'rpIdHash', overrides: { rpId: 'evil.example' } },
  {
    name: 'type webauthn.create',
    check: 'clientData.type',
    overrides: { type: 'webauthn.create' },
  },
  { name: 'another challenge', check: 'challenge', overrides: { challenge: handle } },
  { name: 'another origin', check: 'origin', overrides: { origin: 'https://evil.example' } },
  { name: 'crossOrigin true', check: 'crossOrigin', overrides: { crossOrigin: true } },
  { name: 'a topOrigin', check: 'topOrigin', overrides: { topOrigin: origin } },
  { name: 'UP clear', check: 'flags.up', overrides: { flags: 0x04 } },
  { name: 'UV clear', check: 'flags.uv', overrides: { flags: 0x01 } },
  { name: 'BS without BE', check: 'flags.bs', overrides: { flags: 0x15 } },
  { name: 'BE set while stored clear', check: 'flags.be', overrides: { flags: 0x0d } },
  { name: 'BE clear while stored set', check: 'flags.be', stored: { backupEligible: true } },
  { name: 'AT set', check: 'flags.at', overrides: { flags: 0x45 } },
  {
    name: 'a trailing byte without ED',
    check: 'authData',
    overrides: { authDataTail: Uint8Array.of(0) },
  },
  { name: 'a flipped signature bit', check: 'signature', overrides: { flipSignature: true } },
  {
    name: 'authenticator data changed after signing',
    check: 'signature',
    overrides: { tamperAuthData: true },
  },
  {
    name: 'a counter that goes back (5 then 3)',
    check: 'counter',
    overrides: { signCount: 3 },
    stored: { signCount: 5 },
  },
  {
    name: 'a counter that stays (5 then 5)',
    check: 'counter',
    overrides: { signCount: 5 },
    stored: { signCount: 5 },
  },
  { name: 'a counter that drops to 0 (5 then 0)', check: 'counter', stored: { signCount: 5 } },
];

describe('passkey assertions', () => {
  it.each(refusals)('refuses $name as $check', ({ check, overrides, stored }) => {
    expect(run(overrides, stored)).toEqual({ ok: false, check });
  });

  it('refuses a type other than public-key as encoding', () => {
    const device = softAuthenticator('Ed25519');
    device.create({ rp: { id: rpId }, user: { id: handle }, challenge }, { origin });
    const credential = { ...device.assert(options, { origin }), type: 'password' };
    expect(readAssertion(credential)).toEqual({ ok: false, check: 'encoding' });
  });

  it('refuses a stored credential without a user handle or a key', () => {
    const device = softAuthenticator('Ed25519');
    device.create({ rp: { id: rpId }, user: { id: handle }, challenge }, { origin });
    const read = readAssertion(device.assert(options, { origin }));
    if (!read.ok) throw new Error('the assertion must read');
    const stored = { rpId, signCount: 0, backupEligible: false };
    expect(verifyAssertion({ challenge, rpId }, party, stored, read.value)).toEqual({
      ok: false,
      check: 'userHandle',
    });
    expect(
      verifyAssertion({ challenge, rpId }, party, { ...stored, userHandle: handle }, read.value),
    ).toEqual({ ok: false, check: 'cose' });
  });

  it('refuses a stored key with an unsupported algorithm as cose', () => {
    const device = softAuthenticator('Ed25519');
    device.create({ rp: { id: rpId }, user: { id: handle }, challenge }, { origin });
    const read = readAssertion(device.assert(options, { origin }));
    if (!read.ok) throw new Error('the assertion must read');
    const publicKey = Buffer.from(encodeCbor(new Map(device.coseKey).set(3, -999))).toString(
      'base64url',
    );
    const stored = { rpId, signCount: 0, backupEligible: false, userHandle: handle, publicKey };
    expect(verifyAssertion({ challenge, rpId }, party, stored, read.value)).toEqual({
      ok: false,
      check: 'cose',
    });
  });

  it('accepts one extension map with ED set', () => {
    const overrides = { flags: 0x85, authDataTail: encodeCbor(new Map()) };
    expect(run(overrides)).toEqual({ ok: true, value: { signCount: 0, backedUp: false } });
  });

  it('accepts a counter of 0 then 0 and of 0 then 7', () => {
    expect(run({}, { signCount: 0 })).toEqual({
      ok: true,
      value: { signCount: 0, backedUp: false },
    });
    expect(run({ signCount: 7 })).toEqual({ ok: true, value: { signCount: 7, backedUp: false } });
  });

  it('reads the backed-up flag', () => {
    expect(run({ flags: 0x1d }, { backupEligible: true })).toEqual({
      ok: true,
      value: { signCount: 0, backedUp: true },
    });
  });

  it.each(['Ed25519', 'P-256', 'RSA-2048'] as const)(
    'accepts an honest %s assertion',
    (algorithm) => {
      expect(run({}, {}, algorithm)).toEqual({
        ok: true,
        value: { signCount: 0, backedUp: false },
      });
    },
  );
});
