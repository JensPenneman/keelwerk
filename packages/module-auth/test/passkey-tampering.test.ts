import { type LoggedLine, recordingLogger } from '@keelwerk/testing';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { PasskeyCheck } from '../src/lib/checked.ts';
import type { CborValue } from '../src/lib/read-cbor.ts';
import { asBearer, codeOf, enrol, signIn } from './support/auth-calls.ts';
import { type BootedAuth, bootAuth, type StorageKind } from './support/boot-auth.ts';
import { encodeCbor } from './support/encode-cbor.ts';
import { configurePasskeys, freshHandleNonce, registerPasskey } from './support/passkey-calls.ts';
import {
  type SoftAlgorithm,
  type SoftAuthenticator,
  type SoftOverrides,
  softAuthenticator,
} from './support/soft-authenticator.ts';

interface Tampering {
  readonly name: string;
  /** The check that must refuse it, as the log line names it. */
  readonly check: PasskeyCheck;
  readonly algorithm?: SoftAlgorithm;
  readonly attestation?: 'none' | 'packed';
  readonly overrides: (device: SoftAuthenticator) => SoftOverrides;
}

const other = Buffer.from(new Uint8Array(32).fill(9)).toString('base64url');
const tamperings: readonly Tampering[] = [
  {
    name: 'a clientDataJSON type of webauthn.get',
    check: 'clientData.type',
    overrides: () => ({ type: 'webauthn.get' }),
  },
  { name: 'a changed challenge', check: 'challenge', overrides: () => ({ challenge: other }) },
  { name: 'crossOrigin true', check: 'crossOrigin', overrides: () => ({ crossOrigin: true }) },
  {
    name: 'a topOrigin',
    check: 'topOrigin',
    overrides: () => ({ topOrigin: 'https://acme.example' }),
  },
  { name: 'a wrong rpIdHash', check: 'rpIdHash', overrides: () => ({ rpId: 'evil.example' }) },
  { name: 'the UP flag clear', check: 'flags.up', overrides: () => ({ flags: 0x44 }) },
  { name: 'the UV flag clear', check: 'flags.uv', overrides: () => ({ flags: 0x41 }) },
  { name: 'BS without BE', check: 'flags.bs', overrides: () => ({ flags: 0x55 }) },
  { name: 'the AT flag clear', check: 'flags.at', overrides: () => ({ flags: 0x05 }) },
  {
    name: 'an authData credential id unlike rawId',
    check: 'credentialId',
    overrides: () => ({ id: other, rawId: other }),
  },
  { name: 'an id unlike rawId', check: 'credentialId', overrides: () => ({ id: other }) },
  {
    name: 'a credential id of 1,024 bytes',
    check: 'credentialId',
    overrides: () => ({ credentialId: new Uint8Array(1024).fill(1) }),
  },
  {
    name: 'a second text form of rawId',
    check: 'encoding',
    overrides: () => ({ padding: { member: 'rawId', form: 'spare' } }),
  },
  {
    name: 'trailing bytes after the attestation object',
    check: 'cbor',
    overrides: () => ({ attestationTail: Uint8Array.of(0) }),
  },
  { name: 'an ED flag without extensions', check: 'cbor', overrides: () => ({ flags: 0xc5 }) },
  { name: 'a COSE key with alg -35', check: 'algorithm', overrides: () => ({ alg: -35 }) },
  { name: 'an RSA 1024 key', check: 'cose', algorithm: 'RSA-1024', overrides: () => ({}) },
  {
    name: 'an off-curve P-256 point under fmt none',
    check: 'cose',
    algorithm: 'P-256',
    overrides: (device) => {
      const key = new Map(device.coseKey);
      const y = key.get(-3);
      if (!(y instanceof Uint8Array)) throw new Error('no y');
      key.set(
        -3,
        Uint8Array.from(y, (byte) => byte ^ 1),
      );
      return { coseKey: encodeCbor(key) };
    },
  },
  {
    name: 'an Ed25519 key whose base64url text is over 2,048 characters',
    check: 'cose',
    algorithm: 'Ed25519',
    overrides: (device) => ({
      coseKey: encodeCbor(new Map(device.coseKey).set(4, new Uint8Array(1600).fill(7))),
    }),
  },
  {
    name: 'fmt none with a non-empty attStmt',
    check: 'attestation',
    overrides: () => ({ attStmt: new Map<number | string, CborValue>([['a', 1]]) }),
  },
  {
    name: 'packed self with a flipped signature bit',
    check: 'attestation',
    attestation: 'packed',
    overrides: () => ({ flipSignature: true }),
  },
  {
    name: 'packed with an x5c',
    check: 'attestation',
    attestation: 'packed',
    overrides: () => ({
      attStmt: new Map<number | string, CborValue>([
        ['alg', -7],
        ['sig', Uint8Array.of(1)],
        ['x5c', [Uint8Array.of(1)]],
      ]),
    }),
  },
  { name: 'fmt fido-u2f', check: 'attestation', overrides: () => ({ fmt: 'fido-u2f' }) },
];

describe.each(['memory', 'pglite'] as const)('passkey tampering on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 60_000 : 10_000;
  const lines: LoggedLine[] = [];
  let auth: BootedAuth;
  let headers: Record<string, string>;

  beforeAll(async () => {
    auth = await bootAuth(kind, {}, recordingLogger(lines));
    await configurePasskeys(auth);
    await enrol(auth);
    headers = asBearer((await signIn(auth)).sessionToken);
  }, 120_000);
  afterAll(() => auth.runtime.stop());

  const passkeys = async (): Promise<number> => {
    const descriptor = auth.runtime.app.registry.entities.get('auth.credential')?.descriptor;
    if (descriptor === undefined) throw new Error('no auth.credential');
    const rows = await auth.inUnit(
      async (unit) =>
        (await unit.rows.find(descriptor, { select: Object.keys(descriptor.fields) })).rows,
      { sealed: true },
    );
    return rows.filter((row) => row.kind === 'passkey').length;
  };

  test.each(tamperings)('refuses $name and writes nothing', { timeout }, async (tampering) => {
    const before = await passkeys();
    lines.length = 0;
    const device = softAuthenticator(tampering.algorithm ?? 'P-256', tampering.attestation);
    const done = await registerPasskey(auth, headers, device, tampering.overrides(device));
    expect(codeOf(done)).toBe('auth.passkey_refused');
    const refused = lines.filter((line) => line.message === 'passkey registration refused');
    expect(refused.map((line) => line.fields?.check)).toEqual([tampering.check]);
    expect(await passkeys()).toBe(before);
  });

  test.each(['clientDataJSON', 'rawId'] as const)(
    'refuses padding on %s as core.validation and writes nothing',
    { timeout },
    async (member) => {
      const before = await passkeys();
      lines.length = 0;
      const device = softAuthenticator('P-256');
      const done = await registerPasskey(auth, headers, device, {
        padding: { member, form: 'padded' },
      });
      expect(codeOf(done)).toBe('core.validation');
      expect(lines.filter((line) => line.message === 'passkey registration refused')).toEqual([]);
      expect(await passkeys()).toBe(before);
    },
  );

  test('accepts packed self attestation', { timeout }, async () => {
    const before = await passkeys();
    for (const algorithm of ['Ed25519', 'P-256', 'RSA-2048'] as const) {
      const done = await registerPasskey(auth, headers, softAuthenticator(algorithm, 'packed'));
      expect(done.ok, algorithm).toBe(true);
    }
    expect(await passkeys()).toBe(before + 3);
  });

  test('logs one line with ceremonyId and check, and nothing secret', { timeout }, async () => {
    lines.length = 0;
    const device = softAuthenticator('Ed25519');
    const started = await auth.request(
      'auth.startPasskeyRegistration',
      { handleNonce: freshHandleNonce() },
      { headers },
    );
    if (!started.ok) throw started.error;
    const { ceremonyId, options } = started.value as {
      ceremonyId: string;
      options: { challenge: string };
    };
    const credential = device.create(options, { origin: 'https://evil.example' });
    const done = await auth.request(
      'auth.finishPasskeyRegistration',
      { ceremonyId, credential },
      { headers },
    );
    expect(codeOf(done)).toBe('auth.passkey_refused');
    const refused = lines.filter((line) => line.message === 'passkey registration refused');
    expect(refused).toHaveLength(1);
    expect(refused[0]?.fields).toMatchObject({ ceremonyId, check: 'origin' });
    const text = JSON.stringify(lines);
    for (const secret of [
      options.challenge,
      'evil.example',
      credential.rawId,
      credential.response.attestationObject,
      Buffer.from(encodeCbor(device.coseKey)).toString('base64url'),
    ]) {
      expect(text).not.toContain(secret);
    }
  });
});
