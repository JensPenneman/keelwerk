import {
  type AdmissionInput,
  type AdmissionVerdict,
  type BucketCharge,
  defineFill,
  type NormalizerRegistry,
  normalizerRegistry,
  parseToken,
  unknownClientAddress,
  within,
} from '@keelwerk/core';
import { authBase } from '../../../base.ts';
import { addressBucket } from '../../../lib/address-bucket.ts';
import { identifierBucket } from '../../../lib/identifier-bucket.ts';
import { subjectBucket } from '../../../lib/subject-bucket.ts';
import { toCore } from '../contribution.ts';

const limited = [
  'auth.signUp',
  'auth.login',
  'auth.reauthenticate',
  'accounts.profile.changePassword',
  'auth.requestPasswordReset',
  'auth.resetPassword',
  'auth.startPasskeyRegistration',
  'auth.finishPasskeyRegistration',
  'auth.startPasskeySignIn',
  'auth.signInWithPasskey',
  'auth.checkPasskeyLink',
  'auth.startLinkRegistration',
  'auth.finishLinkRegistration',
] as const;
/** The actions that write a ceremony: each start pays one token of the tenant's `ceremony-starts` bucket, so the rows cannot grow faster than that. */
const ceremonyStarts = [
  'auth.startPasskeyRegistration',
  'auth.startPasskeySignIn',
  'auth.startLinkRegistration',
] as const;
const secondsPerMinute = 60;
const ceremonyBurnSeconds = 300;

function identifierOf(input: unknown): string | undefined {
  if (typeof input !== 'object' || input === null || !('identifier' in input)) return undefined;
  return typeof input.identifier === 'string' ? input.identifier : undefined;
}

function tokenOf(input: unknown): string | undefined {
  if (typeof input !== 'object' || input === null || !('token' in input)) return undefined;
  return typeof input.token === 'string' ? input.token : undefined;
}

/** The id as validation reads it: a UUID in either case is one ceremony, so both spellings share one bucket. */
function ceremonyIdOf(input: unknown): string | undefined {
  if (typeof input !== 'object' || input === null || !('ceremonyId' in input)) return undefined;
  return typeof input.ceremonyId === 'string' ? input.ceremonyId.toLowerCase() : undefined;
}

function currentPasswordGiven(input: unknown): boolean {
  return (
    typeof input === 'object' &&
    input !== null &&
    'currentPassword' in input &&
    input.currentPassword !== undefined
  );
}

/** The key the failures of one attempt are counted under, per action (17.2.6). Changing the password shares the bucket of `reauthenticate`, so the two cannot be guessed at in turn. */
function failureKey(input: AdmissionInput, registry: NormalizerRegistry): string | undefined {
  if (input.action === 'auth.reauthenticate') {
    return input.principal.kind === 'user' ? subjectBucket(input.principal.subject) : undefined;
  }
  if (input.action === 'accounts.profile.changePassword') {
    // Only a given current password can fail with `auth.invalid_credentials`; without one the
    // attempt answers `auth.reauthentication_required`, which is no guess and must not lock the subject.
    return input.principal.kind === 'user' && currentPasswordGiven(input.input)
      ? subjectBucket(input.principal.subject)
      : undefined;
  }
  if (
    input.action === 'auth.resetPassword' ||
    input.action === 'auth.checkPasskeyLink' ||
    input.action === 'auth.startLinkRegistration'
  ) {
    const token = tokenOf(input.input);
    const parsed = token === undefined ? undefined : parseToken(token);
    if (parsed === undefined) return undefined;
    return `${input.action === 'auth.resetPassword' ? 'reset-token' : 'passkey-link'}:${parsed.publicId}`;
  }
  if (input.action === 'auth.requestPasswordReset') return undefined;
  const identifier = identifierOf(input.input);
  return identifier === undefined ? undefined : identifierBucket(identifier, registry);
}

/** What one declared failure of an attempt costs, per action. A refused passkey or link finish or sign-in burns its ceremony: one failure, refilled after five minutes. */
function failureCharge(
  input: AdmissionInput,
  registry: NormalizerRegistry,
  limits: {
    readonly identifierFailedAttempts: number;
    readonly identifierFailureWindowMinutes: number;
  },
): BucketCharge | undefined {
  if (
    input.action === 'auth.finishPasskeyRegistration' ||
    input.action === 'auth.finishLinkRegistration' ||
    input.action === 'auth.signInWithPasskey'
  ) {
    const ceremonyId = ceremonyIdOf(input.input);
    return ceremonyId === undefined
      ? undefined
      : { bucket: `ceremony:${ceremonyId}`, capacity: 1, refillPerSecond: 1 / ceremonyBurnSeconds };
  }
  const bucket = failureKey(input, registry);
  return bucket === undefined
    ? undefined
    : {
        bucket,
        capacity: limits.identifierFailedAttempts,
        refillPerSecond:
          limits.identifierFailedAttempts /
          (limits.identifierFailureWindowMinutes * secondsPerMinute),
      };
}

/**
 * The rate-limit rule of 17.2.6 (S-36): per remote address a bucket charged at `admit`, per
 * identifier a bucket charged only when the attempt fails with a declared error. The kernel keys
 * both by an HMAC, so no plain address or identifier is stored. A passkey ceremony start also pays
 * one token of the tenant's `ceremony-starts` bucket, and a refused passkey or link finish or sign-in burns its ceremony.
 */
export const invocationMiddlewareFill = defineFill(
  within(authBase, toCore),
  'invocationMiddleware',
  (own) => {
    const registry = normalizerRegistry();
    return (input: AdmissionInput): AdmissionVerdict => {
      if (!(limited as readonly string[]).includes(input.action))
        return { kind: 'charge', demand: { admit: [], onDeclaredError: [] } };
      const limits = own.config;
      // A carrier without a connection shares one bucket, so an in-process call or a transport that builds its own carrier cannot go past the address limit.
      const address = input.request.connection?.remote.address ?? unknownClientAddress;
      const failure = failureCharge(input, registry, limits);
      const admit: BucketCharge[] = [
        {
          bucket: `address:${addressBucket(address)}`,
          capacity: limits.addressAttemptsPerMinute,
          refillPerSecond: limits.addressAttemptsPerMinute / secondsPerMinute,
        },
      ];
      const onDeclaredError: BucketCharge[] = failure === undefined ? [] : [failure];
      if ((ceremonyStarts as readonly string[]).includes(input.action)) {
        admit.push({
          bucket: 'ceremony-starts',
          capacity: limits.ceremonyStartsPerMinute,
          refillPerSecond: limits.ceremonyStartsPerMinute / secondsPerMinute,
        });
      }
      return { kind: 'charge', demand: { admit, onDeclaredError } };
    };
  },
);
