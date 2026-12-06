import { decodeBase64Url } from '@keelwerk/core/wire';
import type { Checked } from './checked.ts';

/**
 * A base64url member of a passkey answer as bytes: at most `maxLength` characters, in the one text
 * form of its bytes (no padding, no other alphabet, no spare bits) and at least one byte; else `encoding`.
 */
export function decodePasskeyMember(text: string, maxLength: number): Checked<Uint8Array> {
  const bytes = text.length > maxLength ? undefined : decodeBase64Url(text);
  if (bytes === undefined || bytes.length === 0) return { ok: false, check: 'encoding' };
  return { ok: true, value: bytes };
}
