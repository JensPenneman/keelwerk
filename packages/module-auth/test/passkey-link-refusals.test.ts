import { type LoggedLine, recordingLogger, testOperator } from '@keelwerk/testing';
import { describe, expect, onTestFinished, test } from 'vitest';
import { asBearer, codeOf, enrol, signIn, subjectOf } from './support/auth-calls.ts';
import { type BootedAuth, bootAuth, type StorageKind } from './support/boot-auth.ts';
import { issueLink, linkAnswer, publicIdOf, registerByLink } from './support/link-calls.ts';
import {
  base64urlForms,
  configurePasskeys,
  freshHandleNonce,
  sealedRows,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

const person = '018f0000-0000-7000-8000-000000000011';

describe.each(['memory', 'pglite'] as const)('passkey link refusals on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 60_000 : 10_000;

  async function boot(lines: LoggedLine[] = []) {
    const auth = await bootAuth(kind, {}, recordingLogger(lines));
    onTestFinished(() => auth.runtime.stop());
    await configurePasskeys(auth);
    await configurePasskeys(auth, 'globex');
    return auth;
  }

  const startOf = async (auth: BootedAuth, token: string) => {
    const started = await auth.request('auth.startLinkRegistration', {
      token,
      handleNonce: freshHandleNonce(),
    });
    if (!started.ok) throw started.error;
    return started.value as { ceremonyId: string; options: { challenge: string } };
  };

  test('a used link is refused on a start and on a finish of another ceremony', {
    timeout,
  }, async () => {
    const lines: LoggedLine[] = [];
    const auth = await boot(lines);
    const { token } = await issueLink(auth, { subject: person });
    const device = softAuthenticator('Ed25519');
    const spare = await startOf(auth, token);
    linkAnswer((await registerByLink(auth, token, device)).outcome);

    const again = await auth.request('auth.startLinkRegistration', {
      token,
      handleNonce: freshHandleNonce(),
    });
    expect(codeOf(again)).toBe('auth.link_invalid');
    const late = await auth.request('auth.finishLinkRegistration', {
      ceremonyId: spare.ceremonyId,
      credential: softAuthenticator('P-256').create(spare.options, {
        origin: 'https://acme.example',
      }),
    });
    expect(codeOf(late)).toBe('auth.link_invalid');
    expect(
      lines.filter((line) => line.message === 'passkey link registration refused'),
    ).toMatchObject([{ fields: { ceremonyId: spare.ceremonyId, check: 'link' } }]);
    expect(await sealedRows(auth, 'auth.credential')).toHaveLength(1);
  });

  test('two finishes sent together on one link give one passkey and one session', {
    timeout,
  }, async () => {
    const auth = await boot();
    const { token } = await issueLink(auth, { subject: person });
    const first = await startOf(auth, token);
    const second = await startOf(auth, token);
    const devices = [softAuthenticator('Ed25519'), softAuthenticator('P-256')] as const;
    const outcomes = await Promise.all([
      auth.request('auth.finishLinkRegistration', {
        ceremonyId: first.ceremonyId,
        credential: devices[0].create(first.options, { origin: 'https://acme.example' }),
      }),
      auth.request('auth.finishLinkRegistration', {
        ceremonyId: second.ceremonyId,
        credential: devices[1].create(second.options, { origin: 'https://acme.example' }),
      }),
    ]);
    expect(outcomes.filter((outcome) => outcome.ok)).toHaveLength(1);
    expect(outcomes.map(codeOf).filter((code) => code !== undefined)).toEqual([
      'auth.link_invalid',
    ]);
    expect(await sealedRows(auth, 'auth.credential')).toHaveLength(1);
    expect(await sealedRows(auth, 'auth.session')).toHaveLength(1);
  });

  test('a link passes one millisecond before its expiry and is refused at it', {
    timeout,
  }, async () => {
    const auth = await boot();
    const early = await issueLink(auth, { subject: person });
    auth.clock.advance({ minutes: 14 });
    const started = await startOf(auth, early.token);
    auth.clock.advance({ milliseconds: 59_999 });
    expect((await auth.request('auth.checkPasskeyLink', { token: early.token })).ok).toBe(true);
    expect((await startOf(auth, early.token)).ceremonyId).toBeDefined();
    const answer = await auth.request('auth.finishLinkRegistration', {
      ceremonyId: started.ceremonyId,
      credential: softAuthenticator('Ed25519').create(started.options, {
        origin: 'https://acme.example',
      }),
    });
    expect(answer.ok).toBe(true);

    const late = await issueLink(auth, { subject: '018f0000-0000-7000-8000-000000000012' });
    auth.clock.advance({ minutes: 14 });
    const open = await startOf(auth, late.token);
    auth.clock.advance({ minutes: 1 });
    expect(codeOf(await auth.request('auth.checkPasskeyLink', { token: late.token }))).toBe(
      'auth.link_invalid',
    );
    expect(
      codeOf(
        await auth.request('auth.startLinkRegistration', {
          token: late.token,
          handleNonce: freshHandleNonce(),
        }),
      ),
    ).toBe('auth.link_invalid');
    // The ceremony never outlives its link, so at the link's expiry the ceremony is the one refused.
    expect(
      codeOf(
        await auth.request('auth.finishLinkRegistration', {
          ceremonyId: open.ceremonyId,
          credential: softAuthenticator('Ed25519').create(open.options, {
            origin: 'https://acme.example',
          }),
        }),
      ),
    ).toBe('auth.ceremony_invalid');
  });

  test('a forged token, another tenant and a reset token are refused, and the sixth wrong try is rate limited', {
    timeout,
  }, async () => {
    const auth = await boot();
    const { token } = await issueLink(auth, { subject: person });
    const id = publicIdOf(token);
    const forged = `pkl_${id}_${'a'.repeat(52)}`;
    expect(codeOf(await auth.request('auth.checkPasskeyLink', { token: forged }))).toBe(
      'auth.link_invalid',
    );
    expect(
      codeOf(await auth.request('auth.checkPasskeyLink', { token }, { tenant: 'globex' })),
    ).toBe('auth.link_invalid');
    await enrol(auth);
    const reset = await auth
      .client(testOperator())
      .attempt('auth.issueResetLink', { identifier: 'ada@example.org' });
    if (!reset.ok) throw reset.error;
    const resetToken = (reset.value as { token: string }).token;
    expect(codeOf(await auth.request('auth.checkPasskeyLink', { token: resetToken }))).toBe(
      'auth.link_invalid',
    );
    expect(
      codeOf(
        await auth.request('auth.startLinkRegistration', {
          token: forged,
          handleNonce: freshHandleNonce(),
        }),
      ),
    ).toBe('auth.link_invalid');
    for (let attempt = 0; attempt < 3; attempt += 1) {
      expect(codeOf(await auth.request('auth.checkPasskeyLink', { token: forged }))).toBe(
        'auth.link_invalid',
      );
    }
    expect(codeOf(await auth.request('auth.checkPasskeyLink', { token: forged }))).toBe(
      'core.rate_limited',
    );
  });

  test('a session ceremony on the link finish, and a link ceremony on the session finish, are refused', {
    timeout,
  }, async () => {
    const auth = await boot();
    await enrol(auth);
    const session = await signIn(auth);
    const headers = asBearer(session.sessionToken);
    const subject = await subjectOf(auth, session);
    const started = await auth.request(
      'auth.startPasskeyRegistration',
      { handleNonce: freshHandleNonce() },
      { headers },
    );
    if (!started.ok) throw started.error;
    const own = started.value as { ceremonyId: string; options: { challenge: string } };
    const { token } = await issueLink(auth, { subject });
    const linked = await startOf(auth, token);
    const device = softAuthenticator('Ed25519');
    expect(
      codeOf(
        await auth.request('auth.finishLinkRegistration', {
          ceremonyId: own.ceremonyId,
          credential: device.create(own.options, { origin: 'https://acme.example' }),
        }),
      ),
    ).toBe('auth.ceremony_invalid');
    expect(
      codeOf(
        await auth.request(
          'auth.finishPasskeyRegistration',
          {
            ceremonyId: linked.ceremonyId,
            credential: device.create(linked.options, { origin: 'https://acme.example' }),
          },
          { headers },
        ),
      ),
    ).toBe('auth.ceremony_invalid');
    expect(await sealedRows(auth, 'auth.credential')).toHaveLength(1);
  });

  test('refusal lines hold no token, public id, challenge, origin or key', {
    timeout,
  }, async () => {
    const lines: LoggedLine[] = [];
    const auth = await boot(lines);
    const { token } = await issueLink(auth, { subject: person });
    const device = softAuthenticator('Ed25519');
    const started = await startOf(auth, token);
    const refused = await auth.request('auth.finishLinkRegistration', {
      ceremonyId: started.ceremonyId,
      credential: device.create(started.options, { origin: 'https://evil.example' }),
    });
    expect(codeOf(refused)).toBe('auth.passkey_refused');
    await auth.request('auth.checkPasskeyLink', {
      token: `pkl_${publicIdOf(token)}_${'b'.repeat(52)}`,
    });
    expect(
      lines.filter((line) => line.message.startsWith('passkey link')).map((line) => line.message),
    ).toEqual(
      expect.arrayContaining([
        'passkey link issued',
        'passkey link registration refused',
        'passkey link refused',
      ]),
    );
    const text = JSON.stringify(lines);
    const secrets = [
      token,
      publicIdOf(token),
      started.options.challenge,
      'evil.example',
      'acme.example',
      ...base64urlForms(Buffer.from(device.credentialId).toString('base64url')),
    ];
    for (const secret of secrets) expect(text, secret).not.toContain(secret);
  });
});
