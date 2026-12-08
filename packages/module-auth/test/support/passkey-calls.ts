import { randomBytes } from 'node:crypto';
import type { Logger } from '@keelwerk/core';
import { testOperator } from '@keelwerk/testing';
import { onTestFinished } from 'vitest';
import { asBearer, enrol, type Requester, type Session, signIn, subjectOf } from './auth-calls.ts';
import { type BootedAuth, bootAuth, type StorageKind } from './boot-auth.ts';
import type { SoftAuthenticator, SoftOverrides } from './soft-authenticator.ts';

/** What a sign-in is sent with: the headers, the address and the tenant of the request. */
type Carrier = NonNullable<Parameters<Requester['request']>[2]>;

/** What a passkey sign-in answers. */
interface PasskeyAnswer {
  readonly sessionToken: string;
  readonly sessionId: string;
  readonly expiresAt: Temporal.Instant;
  readonly subject: string;
  readonly credentialId: string;
}

/** Sets the tenant's relying party as an operator: rpId `<tenant>.example`, origin `https://<tenant>.example`. */
export async function configurePasskeys(
  app: Pick<BootedAuth, 'client'>,
  tenant: 'acme' | 'globex' = 'acme',
): Promise<void> {
  const done = await app.client(testOperator(), tenant).attempt('auth.setRelyingParty', {
    rpId: `${tenant}.example`,
    name: `The ${tenant} tenant`,
    origins: [`https://${tenant}.example`],
  });
  if (!done.ok) throw done.error;
}

/** A fresh handle nonce: 32 bytes from a cryptographic random source, as unpadded base64url. */
export function freshHandleNonce(): string {
  return randomBytes(32).toString('base64url');
}

/** Every form a base64url value could be found in: its text, its hex and its raw bytes as latin1. */
export function base64urlForms(...values: readonly string[]): string[] {
  return values.flatMap((text) => {
    const bytes = Buffer.from(text, 'base64url');
    return [text, bytes.toString('hex'), bytes.toString('latin1')];
  });
}

/** Starts a registration as the holder of `headers`, then finishes it with `device` (overrides apply to the finish only). */
export async function registerPasskey(
  app: Requester,
  headers: Readonly<Record<string, string>>,
  device: SoftAuthenticator,
  overrides: SoftOverrides = {},
  tenant: 'acme' | 'globex' = 'acme',
): ReturnType<BootedAuth['request']> {
  const started = await app.request(
    'auth.startPasskeyRegistration',
    { handleNonce: freshHandleNonce() },
    { headers, tenant },
  );
  if (!started.ok) return started;
  const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
  return app.request(
    'auth.finishPasskeyRegistration',
    {
      ceremonyId,
      credential: device.create(options, { origin: `https://${tenant}.example`, ...overrides }),
    },
    { headers, tenant },
  );
}

/** Starts a passkey sign-in and answers its ceremony id and options. */
export async function startSignInCeremony(
  app: Requester,
  carrier: Carrier = {},
): Promise<{ readonly ceremonyId: string; readonly options: { readonly challenge: string } }> {
  const started = await app.request('auth.startPasskeySignIn', {}, carrier);
  if (!started.ok) throw started.error;
  return started.value as { ceremonyId: string; options: { challenge: string } };
}

/** Starts a sign-in, then finishes it with `device`; the overrides apply to the assertion only. */
export async function passkeySignIn(
  app: Requester,
  device: SoftAuthenticator,
  overrides: SoftOverrides = {},
  carrier: Carrier = {},
): ReturnType<BootedAuth['request']> {
  const { ceremonyId, options } = await startSignInCeremony(app, carrier);
  const origin = `https://${carrier.tenant ?? 'acme'}.example`;
  return app.request(
    'auth.signInWithPasskey',
    { ceremonyId, credential: device.assert(options, { origin, ...overrides }) },
    carrier,
  );
}

/** The rows of an entity as the kernel sees them (sealed values opened); with `includeErased`, also the erased and archived rows that no load of the module sees. */
export async function sealedRows(
  app: Pick<BootedAuth, 'runtime' | 'inUnit'>,
  entity: string,
  { includeErased = false }: { readonly includeErased?: boolean } = {},
): Promise<readonly Readonly<Record<string, unknown>>[]> {
  const descriptor = app.runtime.app.registry.entities.get(entity)?.descriptor;
  if (descriptor === undefined) throw new Error(`no ${entity}`);
  return app.inUnit(
    async (unit) =>
      (
        await unit.rows.find(descriptor, {
          select: Object.keys(descriptor.fields),
          includeErased,
          includeArchived: includeErased,
        })
      ).rows,
    { sealed: true },
  );
}

/** The auth app with passkeys set up for acme and a person with a password session; it stops when the test ends. */
export async function bootPasskeys(
  kind: StorageKind,
  config: Readonly<Record<string, unknown>> = {},
  logger?: Logger,
): Promise<{
  readonly auth: BootedAuth;
  readonly session: Session;
  readonly headers: Record<string, string>;
  readonly subject: string;
}> {
  const auth = await bootAuth(kind, config, logger);
  onTestFinished(() => auth.runtime.stop());
  await configurePasskeys(auth);
  await enrol(auth);
  const session = await signIn(auth);
  return {
    auth,
    session,
    headers: asBearer(session.sessionToken),
    subject: await subjectOf(auth, session),
  };
}

/** One row of an entity by id, as the kernel sees it. */
export async function rowById(
  app: Pick<BootedAuth, 'runtime' | 'inUnit'>,
  entity: string,
  id: string,
): Promise<Readonly<Record<string, unknown>> | undefined> {
  return (await sealedRows(app, entity)).find((row) => row.id === id);
}

/** What a refused sign-in must leave as it was: the credential, the sessions it opened and the ceremony. */
export async function signInState(
  app: Pick<BootedAuth, 'runtime' | 'inUnit'>,
  credentialId: string,
  ceremonyId?: string,
) {
  const credential = await rowById(app, 'auth.credential', credentialId);
  return {
    version: credential?.version,
    signCount: credential?.signCount,
    lastUsedAt: String(credential?.lastUsedAt),
    sessions: (await sealedRows(app, 'auth.session')).filter(
      (row) => row.credentialId === credentialId,
    ).length,
    usedAt:
      ceremonyId === undefined
        ? undefined
        : (await rowById(app, 'auth.ceremony', ceremonyId))?.usedAt,
  };
}

/** Starts a sign-in and answers it from `device`, keeping the ceremony id and the outcome whatever it is. */
export async function attemptPasskeySignIn(
  app: Requester,
  device: SoftAuthenticator,
  overrides: SoftOverrides = {},
  carrier: Carrier = {},
) {
  const { ceremonyId, options } = await startSignInCeremony(app, carrier);
  const outcome = await app.request(
    'auth.signInWithPasskey',
    {
      ceremonyId,
      credential: device.assert(options, { origin: 'https://acme.example', ...overrides }),
    },
    carrier,
  );
  return { ceremonyId, outcome };
}

/** Registers a passkey as the holder of `headers` and answers the credential's id. */
export async function registeredPasskey(
  app: Requester,
  headers: Readonly<Record<string, string>>,
  device: SoftAuthenticator,
  overrides: SoftOverrides = {},
): Promise<string> {
  const done = await registerPasskey(app, headers, device, overrides);
  if (!done.ok) throw done.error;
  return (done.value as { credentialId: string }).credentialId;
}

/** The answer of a sign-in that must have succeeded. */
export function passkeyAnswer(outcome: Awaited<ReturnType<typeof passkeySignIn>>): PasskeyAnswer {
  if (!outcome.ok) throw outcome.error;
  return outcome.value as PasskeyAnswer;
}
