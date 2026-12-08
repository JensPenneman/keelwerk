import { findPlaintext, testPrincipal } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, codeOf, enrol, signIn, subjectOf } from './support/auth-calls.ts';
import { type BootedAuth, bootAuth, type StorageKind } from './support/boot-auth.ts';
import { type BootedBoth, bootBoth } from './support/boot-both.ts';
import { encodeCbor } from './support/encode-cbor.ts';
import { configurePasskeys, freshHandleNonce, registerPasskey } from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';
import { walkStore } from './support/store-walk.ts';

const json = (value: unknown): string =>
  JSON.stringify(value, (_key, member: unknown) =>
    typeof member === 'bigint' ? member.toString() : member,
  );

describe.each(['memory', 'pglite'] as const)('passkey registration on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 60_000 : 10_000;

  async function boot(): Promise<{
    both: BootedBoth;
    headers: Record<string, string>;
    subject: string;
  }> {
    const both = await bootBoth(kind);
    onTestFinished(() => both.runtime.stop());
    await configurePasskeys(both);
    await enrol(both);
    const session = await signIn(both);
    return {
      both,
      headers: asBearer(session.sessionToken),
      subject: await subjectOf(both, session),
    };
  }

  test('accepts the members a browser adds to its answer and refuses any other', {
    timeout,
  }, async () => {
    const { both, headers } = await boot();
    const origin = 'https://acme.example';
    const send = async (
      extra: Record<string, unknown>,
      inResponse: Record<string, unknown> = {},
    ) => {
      const started = await both.request(
        'auth.startPasskeyRegistration',
        { handleNonce: freshHandleNonce() },
        { headers },
      );
      if (!started.ok) throw started.error;
      const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
      const credential = softAuthenticator('Ed25519').create(options, { origin });
      return both.request(
        'auth.finishPasskeyRegistration',
        {
          ceremonyId,
          credential: {
            ...credential,
            ...extra,
            response: { ...credential.response, ...inResponse },
          },
        },
        { headers },
      );
    };
    const browser = {
      clientExtensionResults: { credProps: { rk: true } },
      authenticatorAttachment: 'platform',
    };
    expect(
      (
        await send(browser, {
          publicKey: 'MCowBQYDK2VwAyEAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA',
          publicKeyAlgorithm: -8,
          authenticatorData: 'AAAA',
        })
      ).ok,
    ).toBe(true);
    for (const [extra, inResponse] of [
      [{ somethingElse: true }, {}],
      [{ clientExtensionResults: [] }, {}],
      [{}, { somethingElse: true }],
      [{}, { publicKeyAlgorithm: 'x' }],
    ] as const) {
      const refused = await send(extra, inResponse);
      expect(codeOf(refused), JSON.stringify([extra, inResponse])).toBe('core.validation');
    }
  });

  test('registers an Ed25519, a P-256 and an RSA-2048 passkey with the stored fields and addedBy session', {
    timeout,
  }, async () => {
    const { both, headers, subject } = await boot();
    const devices = [
      { device: softAuthenticator('Ed25519'), overrides: {} },
      {
        device: softAuthenticator('P-256', 'packed'),
        overrides: { flags: 0x5d, signCount: 7, transports: ['internal', 'usb', 'weird', 'usb'] },
      },
      { device: softAuthenticator('RSA-2048'), overrides: {} },
    ] as const;
    const ids: string[] = [];
    for (const { device, overrides } of devices) {
      const done = await registerPasskey(both, headers, device, overrides);
      expect(done.ok).toBe(true);
      ids.push(done.ok ? (done.value as { credentialId: string }).credentialId : '');
    }
    const rows = (await both.rows('auth.credential', { sealed: true })).filter(
      (row) => row.kind === 'passkey',
    );
    expect(rows).toHaveLength(3);
    const byId = (id: string) => rows.find((row) => row.id === id);
    for (const [index, { device }] of devices.entries()) {
      const row = byId(ids[index] ?? '');
      expect(row).toMatchObject({
        subject,
        profileId: subject,
        passkeyId: Buffer.from(device.credentialId).toString('base64url'),
        publicKey: Buffer.from(encodeCbor(device.coseKey)).toString('base64url'),
        rpId: 'acme.example',
        addedBy: 'session',
      });
      expect(row?.userHandle).toBe(device.userHandle);
      expect(row?.aaguid).toMatch(/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/);
    }
    expect(byId(ids[0] ?? '')).toMatchObject({
      algorithm: -8,
      signCount: 0,
      backupEligible: false,
      backedUp: false,
    });
    expect(byId(ids[1] ?? '')).toMatchObject({
      algorithm: -7,
      signCount: 7,
      backupEligible: true,
      backedUp: true,
      transports: ['internal', 'usb'],
    });
    expect(byId(ids[2] ?? '')).toMatchObject({ algorithm: -257 });
  });

  test('stores neither the credential id nor the public key in plaintext', {
    timeout,
  }, async () => {
    const { both, headers } = await boot();
    const walk = walkStore(both, kind);
    const device = softAuthenticator('P-256');
    expect((await registerPasskey(both, headers, device, { transports: ['internal'] })).ok).toBe(
      true,
    );
    const secrets = [
      Buffer.from(device.credentialId).toString('base64url'),
      Buffer.from(encodeCbor(device.coseKey)).toString('base64url'),
    ];
    const { text } = await walk.contents();
    expect(text.length).toBeGreaterThan(0);
    expect(findPlaintext(text, secrets)).toEqual([]);
    const second = await both.request(
      'auth.startPasskeyRegistration',
      { handleNonce: freshHandleNonce() },
      { headers },
    );
    expect(second.ok && json(second.value)).toContain(secrets[0]);
    // The ceremony row keeps the user handle sealed, like the credential.
    const handle = second.ok
      ? (second.value as { options: { user: { id: string } } }).options.user.id
      : '';
    expect(handle).toHaveLength(43);
    const ceremonies = await both.rows('auth.ceremony');
    expect(ceremonies.length).toBeGreaterThan(0);
    expect(json(ceremonies)).not.toContain(handle);
    expect(json(await both.rows('auth.ceremony', { sealed: true }))).toContain(handle);
    expect(findPlaintext((await walk.contents()).text, secrets)).toEqual([]);
  });

  test('answers creation options without user names and shows them once', { timeout }, async () => {
    const { both, headers, subject } = await boot();
    const first = softAuthenticator('Ed25519');
    expect((await registerPasskey(both, headers, first)).ok).toBe(true);
    const commandId = crypto.randomUUID();
    const started = await both.request(
      'auth.startPasskeyRegistration',
      { handleNonce: freshHandleNonce() },
      { headers, commandId },
    );
    if (!started.ok) throw started.error;
    const { ceremonyId, options } = started.value as {
      ceremonyId: string;
      options: Record<string, unknown> & {
        user: { id: string };
        rp: unknown;
        challenge: string;
        excludeCredentials: { id: string }[];
      };
    };
    expect(options.user).toEqual({ id: first.userHandle });
    expect(Buffer.from(options.user.id, 'base64url')).toHaveLength(32);
    expect(options.user.id).not.toContain(subject);
    expect(Buffer.from(options.challenge, 'base64url')).toHaveLength(32);
    expect(options).toMatchObject({
      rp: { id: 'acme.example', name: 'The acme tenant' },
      pubKeyCredParams: [
        { type: 'public-key', alg: -8 },
        { type: 'public-key', alg: -7 },
        { type: 'public-key', alg: -257 },
      ],
      timeout: 300000,
      authenticatorSelection: {
        residentKey: 'required',
        requireResidentKey: true,
        userVerification: 'required',
      },
      attestation: 'none',
    });
    expect(options.excludeCredentials).toEqual([
      {
        id: Buffer.from(first.credentialId).toString('base64url'),
        type: 'public-key',
        transports: [],
      },
    ]);
    const second = softAuthenticator('P-256');
    const done = await both.request(
      'auth.finishPasskeyRegistration',
      { ceremonyId, credential: second.create(options, { origin: 'https://acme.example' }) },
      { headers },
    );
    expect(done.ok).toBe(true);
    expect(second.userHandle).toBe(first.userHandle);
    const receipt = await both.inUnit((unit) => unit.receipts.get(commandId));
    expect(receipt).toMatchObject({ action: 'auth.startPasskeyRegistration', status: 'completed' });
    expect(json(receipt)).toContain(ceremonyId);
    expect(json(receipt)).not.toContain(options.challenge);
    expect(json(receipt)).not.toContain(Buffer.from(first.credentialId).toString('base64url'));
    const replay = await both.request(
      'auth.startPasskeyRegistration',
      { handleNonce: freshHandleNonce() },
      { headers, commandId },
    );
    expect(replay.ok ? undefined : replay.error.kind).toBe('conflict');
  });

  test("hides passkeyId, publicKey and userHandle from the owner's query and get", {
    timeout,
  }, async () => {
    const { both, headers, subject } = await boot();
    const device = softAuthenticator('Ed25519');
    const done = await registerPasskey(both, headers, device);
    if (!done.ok) throw done.error;
    const { credentialId } = done.value as { credentialId: string };
    const owner = both.client(testPrincipal(subject));
    const list = await owner.invoke('auth.credential.query', {});
    const row = list.items.find((item) => item.id === credentialId);
    expect(row).toMatchObject({ kind: 'passkey' });
    const got = await owner.invoke('auth.credential.get', { ids: [credentialId as never] });
    expect(json(got)).toContain(credentialId);
    const handle = device.userHandle ?? '';
    for (const shown of [row, got]) {
      for (const name of ['passkeyId', 'publicKey', 'userHandle']) {
        expect(json(shown)).not.toContain(`"${name}"`);
      }
      expect(json(shown)).not.toContain(Buffer.from(device.credentialId).toString('base64url'));
      expect(json(shown)).not.toContain(handle);
    }
  });

  test('carries no profileId without accounts', { timeout }, async () => {
    const auth: BootedAuth = await bootAuth(kind);
    onTestFinished(() => auth.runtime.stop());
    await configurePasskeys(auth);
    await enrol(auth);
    const session = await signIn(auth);
    expect(
      (await registerPasskey(auth, asBearer(session.sessionToken), softAuthenticator('P-256'))).ok,
    ).toBe(true);
    const descriptor = auth.runtime.app.registry.entities.get('auth.credential')?.descriptor;
    if (descriptor === undefined) throw new Error('no auth.credential');
    expect(Object.keys(descriptor.fields)).not.toContain('profileId');
    const rows = await auth.inUnit(
      async (unit) =>
        (await unit.rows.find(descriptor, { select: Object.keys(descriptor.fields) })).rows,
      { sealed: true },
    );
    expect(rows.filter((row) => row.kind === 'passkey')).toHaveLength(1);
  });
});
