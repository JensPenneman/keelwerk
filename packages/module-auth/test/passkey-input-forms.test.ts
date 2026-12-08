import { type LoggedLine, recordingLogger } from '@keelwerk/testing';
import { describe, expect, test } from 'vitest';
import { codeOf } from './support/auth-calls.ts';
import type { StorageKind } from './support/boot-auth.ts';
import {
  bootPasskeys,
  freshHandleNonce,
  registeredPasskey,
  sealedRows,
  signInState,
  startSignInCeremony,
} from './support/passkey-calls.ts';
import { softAuthenticator } from './support/soft-authenticator.ts';

type Path = readonly (string | number)[];
type Form = 'base64url' | 'ascii';

interface Member {
  readonly path: Path;
  readonly form: Form;
}

const origin = 'https://acme.example';
const key = (path: Path): string => path.join('.');

/** The members of the answer to a sign-in that carry free text, and the form each must have. */
const signInMembers: readonly Member[] = [
  { path: ['id'], form: 'base64url' },
  { path: ['rawId'], form: 'base64url' },
  { path: ['type'], form: 'ascii' },
  { path: ['authenticatorAttachment'], form: 'ascii' },
  { path: ['response', 'clientDataJSON'], form: 'base64url' },
  { path: ['response', 'authenticatorData'], form: 'base64url' },
  { path: ['response', 'signature'], form: 'base64url' },
  { path: ['response', 'userHandle'], form: 'base64url' },
];

/** The same for a registration. */
const registrationMembers: readonly Member[] = [
  { path: ['id'], form: 'base64url' },
  { path: ['rawId'], form: 'base64url' },
  { path: ['type'], form: 'ascii' },
  { path: ['authenticatorAttachment'], form: 'ascii' },
  { path: ['response', 'clientDataJSON'], form: 'base64url' },
  { path: ['response', 'attestationObject'], form: 'base64url' },
  { path: ['response', 'publicKey'], form: 'base64url' },
  { path: ['response', 'authenticatorData'], form: 'base64url' },
  { path: ['response', 'transports', 0], form: 'ascii' },
];

/** A copy of `credential` with one member replaced. */
function withMember(credential: object, path: Path, value: string): Record<string, unknown> {
  const copy = structuredClone(credential) as Record<string, unknown>;
  let at: Record<string | number, unknown> = copy;
  for (const step of path.slice(0, -1)) at = at[step] as Record<string | number, unknown>;
  at[path[path.length - 1] as string | number] = value;
  return copy;
}

function read(credential: object, path: Path): string {
  let at: unknown = credential;
  for (const step of path) at = (at as Record<string | number, unknown>)[step];
  return String(at);
}

/** What a caller may send in a member: a lone surrogate alone, after the honest text, and in front of it. */
const surrogates = (honest: string): readonly string[] => [
  '\ud800',
  `${honest}\udc00`,
  `\udbff${honest}`,
];

const errorsOf = (lines: readonly LoggedLine[]): LoggedLine[] =>
  lines.filter((line) => line.level === 'error' || line.message.includes('refused'));

type Booted = Awaited<ReturnType<typeof bootPasskeys>>['auth'];

const eventCount = (auth: Booted): Promise<number> =>
  auth.inUnit(async (unit) => (await unit.events.readAll(null, { limit: 10_000 })).events.length);

/** The forms the sheet names: `+` and `/` in an id, and padding on a rawId. */
const wrongForms: readonly (readonly [Path, (honest: string) => string])[] = [
  [['id'], (honest) => `${honest.slice(0, -1)}+`],
  [['id'], (honest) => `/${honest.slice(1)}`],
  [['rawId'], (honest) => `${honest}=`],
];

describe.each(['memory', 'pglite'] as const)('passkey input forms on %s', (kind: StorageKind) => {
  const timeout = kind === 'pglite' ? 90_000 : 20_000;

  test('auth.signInWithPasskey refuses a member of the wrong form as core.validation and keeps the ceremony', {
    timeout,
  }, async () => {
    const lines: LoggedLine[] = [];
    const { auth, headers } = await bootPasskeys(kind, {}, recordingLogger(lines));
    const device = softAuthenticator('Ed25519');
    const credentialId = await registeredPasskey(auth, headers, device);
    const { ceremonyId, options } = await startSignInCeremony(auth);
    const honest = { ...device.assert(options, { origin }), authenticatorAttachment: 'platform' };
    const before = await signInState(auth, credentialId, ceremonyId);
    const eventsBefore = await eventCount(auth);
    lines.length = 0;
    const sends: (readonly [string, Record<string, unknown>])[] = [
      ...signInMembers.flatMap((member) =>
        surrogates(read(honest, member.path)).map(
          (value) =>
            [
              `${key(member.path)} ${JSON.stringify(value)}`,
              withMember(honest, member.path, value),
            ] as const,
        ),
      ),
      ...wrongForms.map(
        ([path, wrong]) =>
          [
            `${key(path)} in the wrong form`,
            withMember(honest, path, wrong(read(honest, path))),
          ] as const,
      ),
    ];
    for (const [name, credential] of sends) {
      const commandId = crypto.randomUUID();
      const done = await auth.request(
        'auth.signInWithPasskey',
        { ceremonyId, credential },
        { commandId },
      );
      expect(codeOf(done), name).toBe('core.validation');
      expect(await auth.inUnit((unit) => unit.receipts.get(commandId)), name).toBeUndefined();
      expect(await signInState(auth, credentialId, ceremonyId), name).toEqual(before);
      expect(await eventCount(auth), name).toBe(eventsBefore);
    }
    expect(errorsOf(lines)).toEqual([]);
    const done = await auth.request('auth.signInWithPasskey', { ceremonyId, credential: honest });
    expect(done.ok).toBe(true);
  });

  test('auth.finishPasskeyRegistration refuses a member of the wrong form as core.validation and keeps the ceremony', {
    timeout,
  }, async () => {
    const lines: LoggedLine[] = [];
    const { auth, headers } = await bootPasskeys(kind, {}, recordingLogger(lines));
    const started = await auth.request(
      'auth.startPasskeyRegistration',
      { handleNonce: freshHandleNonce() },
      { headers },
    );
    if (!started.ok) throw started.error;
    const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
    const device = softAuthenticator('Ed25519');
    const given = device.create(options, { origin });
    const copy = Buffer.from('a copy of what the attestation holds').toString('base64url');
    const honest = {
      ...given,
      authenticatorAttachment: 'platform',
      response: {
        ...given.response,
        publicKey: copy,
        authenticatorData: copy,
        transports: ['internal'],
      },
    };
    const ceremonies = await sealedRows(auth, 'auth.ceremony');
    const credentials = await sealedRows(auth, 'auth.credential');
    const eventsBefore = await eventCount(auth);
    lines.length = 0;
    const sends: (readonly [string, Record<string, unknown>])[] = [
      ...registrationMembers.flatMap((member) =>
        surrogates(read(honest, member.path)).map(
          (value) =>
            [
              `${key(member.path)} ${JSON.stringify(value)}`,
              withMember(honest, member.path, value),
            ] as const,
        ),
      ),
      ...wrongForms.map(
        ([path, wrong]) =>
          [
            `${key(path)} in the wrong form`,
            withMember(honest, path, wrong(read(honest, path))),
          ] as const,
      ),
    ];
    for (const [name, credential] of sends) {
      const commandId = crypto.randomUUID();
      const done = await auth.request(
        'auth.finishPasskeyRegistration',
        { ceremonyId, credential },
        { headers, commandId },
      );
      expect(codeOf(done), name).toBe('core.validation');
      expect(await auth.inUnit((unit) => unit.receipts.get(commandId)), name).toBeUndefined();
      expect(await sealedRows(auth, 'auth.ceremony'), name).toEqual(ceremonies);
      expect(await sealedRows(auth, 'auth.credential'), name).toEqual(credentials);
      expect(await eventCount(auth), name).toBe(eventsBefore);
    }
    expect(errorsOf(lines)).toEqual([]);
    const done = await auth.request(
      'auth.finishPasskeyRegistration',
      { ceremonyId, credential: honest },
      { headers },
    );
    expect(done.ok).toBe(true);
  });
});
