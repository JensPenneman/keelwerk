import { hmacSha256 } from '@keelwerk/core/crypto';
import { encodeBase64Url } from '@keelwerk/core/wire';

const expiryBytes = 6;
const macBytes = 26;
const purpose = 'keelwerk.auth.signIn.v1';

/**
 * The challenge of a passkey sign-in (17.2.2): 32 bytes as 43 base64url characters. Bytes 0-5 are
 * the expiry in epoch milliseconds, unsigned big-endian; bytes 6-31 are the first 26 bytes of
 * HMAC-SHA-256 under `key` (its UTF-8 text) over
 * JSON.stringify(['keelwerk.auth.signIn.v1', ceremonyId, rpId, expiresAt.epochMilliseconds]).
 * Pure; `ceremonyId` is the lower-case UUID.
 */
export function signInChallenge(
  key: string,
  ceremonyId: string,
  rpId: string,
  expiresAt: Temporal.Instant,
): string {
  const millis = expiresAt.epochMilliseconds;
  const mac = hmacSha256(key, JSON.stringify([purpose, ceremonyId, rpId, millis]));
  const bytes = new Uint8Array(expiryBytes + macBytes);
  for (let index = 0; index < expiryBytes; index += 1) {
    bytes[index] = Math.floor(millis / 2 ** (8 * (expiryBytes - 1 - index))) % 256;
  }
  for (let index = 0; index < macBytes; index += 1) {
    bytes[expiryBytes + index] = Number.parseInt(mac.slice(index * 2, index * 2 + 2), 16);
  }
  return encodeBase64Url(bytes);
}
