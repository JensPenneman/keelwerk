import { timingSafeEqual } from '@keelwerk/core/crypto';
import type { Checked } from './checked.ts';

const maxBytes = 3072;

function member(data: object, name: string): unknown {
  return Object.hasOwn(data, name) ? Reflect.get(data, name) : undefined;
}

/** What the client data of a ceremony must say. */
export interface ExpectedClientData {
  readonly type: 'webauthn.create' | 'webauthn.get';
  readonly challenge: string;
  readonly origins: readonly string[];
}

/**
 * Checks the client data of a ceremony (WebAuthn 7.1 steps 7 to 12). The bytes are limited first,
 * decoded as UTF-8 that refuses invalid input (the decoder drops one leading byte-order mark) and read by
 * `JSON.parse`, which is the specification's own instruction; the top value must be an object. Its
 * `type`, `challenge` and `origin` must be the expected ones, `crossOrigin` absent or false and
 * `topOrigin` absent. Other members are ignored, as the specification asks. Refused as `clientData`,
 * `clientData.type`, `challenge`, `origin`, `crossOrigin` or `topOrigin`.
 */
export function readClientData(bytes: Uint8Array, expected: ExpectedClientData): Checked<null> {
  if (bytes.length > maxBytes) return { ok: false, check: 'clientData' };
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return { ok: false, check: 'clientData' };
  }
  if (typeof data !== 'object' || data === null || Array.isArray(data)) {
    return { ok: false, check: 'clientData' };
  }
  const type = member(data, 'type');
  if (type !== expected.type) return { ok: false, check: 'clientData.type' };
  const challenge = member(data, 'challenge');
  if (typeof challenge !== 'string' || !timingSafeEqual(challenge, expected.challenge)) {
    return { ok: false, check: 'challenge' };
  }
  const origin = member(data, 'origin');
  if (typeof origin !== 'string' || !expected.origins.includes(origin)) {
    return { ok: false, check: 'origin' };
  }
  const crossOrigin = member(data, 'crossOrigin');
  if (crossOrigin !== undefined && crossOrigin !== false)
    return { ok: false, check: 'crossOrigin' };
  if (Object.hasOwn(data, 'topOrigin')) return { ok: false, check: 'topOrigin' };
  return { ok: true, value: null };
}
