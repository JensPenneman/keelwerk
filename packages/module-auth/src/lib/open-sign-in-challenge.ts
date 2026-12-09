import { timingSafeEqual } from '@keelwerk/core/crypto';
import { decodeBase64Url } from '@keelwerk/core/wire';
import { signInChallenge } from './sign-in-challenge.ts';

const challengeBytes = 32;
const expiryBytes = 6;

/**
 * The expiry a challenge carries when `signInChallenge(key, ceremonyId, rpId, expiry)` gives exactly
 * `challenge` (compared with `timingSafeEqual`); undefined when the text is not 32 bytes of
 * base64url or the MAC differs. It does not compare the expiry with the clock.
 */
export function openSignInChallenge(
  key: string,
  ceremonyId: string,
  rpId: string,
  challenge: string,
): Temporal.Instant | undefined {
  const bytes = decodeBase64Url(challenge);
  if (bytes === undefined || bytes.length !== challengeBytes) return undefined;
  let millis = 0;
  for (let index = 0; index < expiryBytes; index += 1) millis = millis * 256 + (bytes[index] ?? 0);
  const expiresAt = Temporal.Instant.fromEpochMilliseconds(millis);
  return timingSafeEqual(challenge, signInChallenge(key, ceremonyId, rpId, expiresAt))
    ? expiresAt
    : undefined;
}
