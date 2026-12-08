import { findPlaintext, type LoggedLine, recordingLogger } from '@keelwerk/testing';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import type { PasskeyCheck } from '../src/lib/checked.ts';
import { asBearer, codeOf, enrol, signIn } from './support/auth-calls.ts';
import { type BootedAuth, bootAuth, type StorageKind } from './support/boot-auth.ts';
import { encodeCbor } from './support/encode-cbor.ts';
import {
  attemptPasskeySignIn,
  base64urlForms,
  configurePasskeys,
  registerPasskey,
  signInState,
  startSignInCeremony,
} from './support/passkey-calls.ts';
import { type SoftOverrides, softAuthenticator } from './support/soft-authenticator.ts';

interface Refusal {
  readonly name: string;
  /** The check that must refuse it, as the log line names it. */
  readonly check: PasskeyCheck;
  readonly overrides: SoftOverrides;
}

const other = Buffer.from(new Uint8Array(32).fill(9)).toString('base64url');
const refusals: readonly Refusal[] = [
  { name: 'a wrong origin', check: 'origin', overrides: { origin: 'https://evil.example' } },
  {
    name: 'the challenge of another ceremony',
    check: 'challenge',
    overrides: { challenge: other },
  },
  {
    name: 'type webauthn.create',
    check: 'clientData.type',
    overrides: { type: 'webauthn.create' },
  },
  { name: 'crossOrigin true', check: 'crossOrigin', overrides: { crossOrigin: true } },
  { name: 'a topOrigin', check: 'topOrigin', overrides: { topOrigin: 'https://acme.example' } },
  { name: 'a wrong rpIdHash', check: 'rpIdHash', overrides: { rpId: 'evil.example' } },
  { name: 'the UP flag clear', check: 'flags.up', overrides: { flags: 0x04 } },
  { name: 'the UV flag clear', check: 'flags.uv', overrides: { flags: 0x01 } },
  { name: 'BS without BE', check: 'flags.bs', overrides: { flags: 0x15 } },
  { name: 'BE unlike the stored value', check: 'flags.be', overrides: { flags: 0x0d } },
  { name: 'the AT flag set', check: 'flags.at', overrides: { flags: 0x45 } },
  {
    name: 'trailing bytes without ED',
    check: 'authData',
    overrides: { authDataTail: Uint8Array.of(0) },
  },
  { name: 'a tampered signature', check: 'signature', overrides: { flipSignature: true } },
  {
    name: 'authenticator data tampered after signing',
    check: 'signature',
    overrides: { tamperAuthData: true },
  },
  {
    name: 'a user handle unlike the stored one',
    check: 'userHandle',
    overrides: { userHandle: other },
  },
  {
    name: 'an assertion without a user handle',
    check: 'userHandle',
    overrides: { userHandle: null },
  },
];

describe.each(['memory', 'pglite'] as const)(
  'passkey sign-in refusals on %s',
  (kind: StorageKind) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;
    const lines: LoggedLine[] = [];
    const device = softAuthenticator('Ed25519');
    let auth: BootedAuth;
    let credentialId: string;

    beforeAll(async () => {
      auth = await bootAuth(kind, {}, recordingLogger(lines));
      await configurePasskeys(auth);
      await enrol(auth);
      const headers = asBearer((await signIn(auth)).sessionToken);
      const done = await registerPasskey(auth, headers, device);
      if (!done.ok) throw done.error;
      credentialId = (done.value as { credentialId: string }).credentialId;
    }, 120_000);
    afterAll(() => auth.runtime.stop());

    test.each(refusals)('refuses $name and writes nothing', { timeout }, async (refusal) => {
      const before = await signInState(auth, credentialId);
      lines.length = 0;
      const { ceremonyId, outcome } = await attemptPasskeySignIn(auth, device, refusal.overrides);
      expect(codeOf(outcome)).toBe('auth.passkey_refused');
      const refused = lines.filter((line) => line.message === 'passkey sign-in refused');
      expect(refused.map((line) => line.fields?.check)).toEqual([refusal.check]);
      expect(await signInState(auth, credentialId, ceremonyId)).toEqual({
        ...before,
        usedAt: undefined,
      });
    });

    test('a refused sign-in burns its ceremony: an honest assertion on it is rate limited', {
      timeout,
    }, async () => {
      const { ceremonyId, options } = await startSignInCeremony(auth);
      const bad = await auth.request('auth.signInWithPasskey', {
        ceremonyId,
        credential: device.assert(options, { origin: 'https://evil.example' }),
      });
      expect(codeOf(bad)).toBe('auth.passkey_refused');
      const honest = await auth.request('auth.signInWithPasskey', {
        ceremonyId,
        credential: device.assert(options, { origin: 'https://acme.example' }),
      });
      expect(codeOf(honest)).toBe('core.rate_limited');
      expect((await signInState(auth, credentialId, ceremonyId)).usedAt).toBeUndefined();
    });

    test('logs one line with ceremonyId and check, and nothing secret', { timeout }, async () => {
      lines.length = 0;
      const { ceremonyId, options } = await startSignInCeremony(auth);
      const credential = device.assert(options, { origin: 'https://evil.example' });
      const done = await auth.request('auth.signInWithPasskey', { ceremonyId, credential });
      expect(codeOf(done)).toBe('auth.passkey_refused');
      const refused = lines.filter((line) => line.message === 'passkey sign-in refused');
      expect(refused).toHaveLength(1);
      expect(refused[0]?.fields).toMatchObject({ ceremonyId, check: 'origin' });
      // Every form of each value: base64url text, hex and the raw bytes as latin1, and the origin as written.
      const secrets = [
        ...base64urlForms(
          options.challenge,
          credential.rawId,
          credential.response.userHandle ?? '',
          credential.response.signature,
          credential.response.authenticatorData,
          credential.response.clientDataJSON,
          Buffer.from(encodeCbor(device.coseKey)).toString('base64url'),
        ),
        'evil.example',
      ];
      expect(secrets.every((secret) => secret !== '')).toBe(true);
      expect(findPlaintext(JSON.stringify(lines), secrets)).toEqual([]);
    });

    test('an unknown credential logs the check unknownCredential', { timeout }, async () => {
      lines.length = 0;
      const { ceremonyId, outcome } = await attemptPasskeySignIn(auth, softAuthenticator('P-256'));
      expect(codeOf(outcome)).toBe('auth.unknown_credential');
      const refused = lines.filter((line) => line.message === 'passkey sign-in refused');
      expect(refused).toHaveLength(1);
      expect(refused[0]?.fields).toMatchObject({ ceremonyId, check: 'unknownCredential' });
    });
  },
);
