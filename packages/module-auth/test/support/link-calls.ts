import { testOperator } from '@keelwerk/testing';
import type { Requester } from './auth-calls.ts';
import type { BootedAuth } from './boot-auth.ts';
import { freshHandleNonce } from './passkey-calls.ts';
import type { SoftAuthenticator, SoftOverrides } from './soft-authenticator.ts';

type Outcome = Awaited<ReturnType<BootedAuth['request']>>;
/** What a request is sent with: the headers, the address and the tenant of the request. */
type Carrier = NonNullable<Parameters<Requester['request']>[2]>;

/** Issues a link as the operator (acme unless named); throws on refusal. */
export async function issueLink(
  app: Pick<BootedAuth, 'client'>,
  input: { subject?: string; allowExisting?: boolean } = {},
  tenant: 'acme' | 'globex' = 'acme',
): Promise<{ token: string; expiresAt: Temporal.Instant; subject: string }> {
  const done = await app
    .client(testOperator(), tenant)
    .attempt('auth.issuePasskeyLink', input as never);
  if (!done.ok) throw done.error;
  return done.value as { token: string; expiresAt: Temporal.Instant; subject: string };
}

/** Starts with a fresh nonce and finishes with `device` (overrides apply to the finish); answers the finish's outcome and the ceremony id. */
export async function registerByLink(
  app: Requester,
  token: string,
  device: SoftAuthenticator,
  overrides: SoftOverrides = {},
  carrier: Carrier = {},
): Promise<{ ceremonyId: string; outcome: Outcome }> {
  const started = await app.request(
    'auth.startLinkRegistration',
    { token, handleNonce: freshHandleNonce() },
    carrier,
  );
  if (!started.ok) throw started.error;
  const { ceremonyId, options } = started.value as { ceremonyId: string; options: unknown };
  const outcome = await app.request(
    'auth.finishLinkRegistration',
    {
      ceremonyId,
      credential: device.create(options, {
        origin: `https://${carrier.tenant ?? 'acme'}.example`,
        ...overrides,
      }),
    },
    carrier,
  );
  return { ceremonyId, outcome };
}

/** The answer of a link finish that must have succeeded. */
export function linkAnswer(outcome: Outcome): {
  sessionToken: string;
  sessionId: string;
  expiresAt: Temporal.Instant;
  subject: string;
  credentialId: string;
} {
  if (!outcome.ok) throw outcome.error;
  return outcome.value as ReturnType<typeof linkAnswer>;
}

/** The public id of a link token: the middle part of `pkl_<public id>_<secret>`. */
export function publicIdOf(token: string): string {
  return token.split('_')[1] ?? '';
}
