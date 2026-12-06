import { randomBytes } from 'node:crypto';
import { testOperator } from '@keelwerk/testing';
import type { Requester } from './auth-calls.ts';
import type { BootedAuth } from './boot-auth.ts';
import type { SoftAuthenticator, SoftOverrides } from './soft-authenticator.ts';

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
