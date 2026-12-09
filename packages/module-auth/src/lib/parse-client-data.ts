const maxBytes = 3072;

/**
 * The client data of a ceremony as a JSON object (WebAuthn 7.1 step 6): at most 3,072 bytes, UTF-8
 * that refuses invalid input (one leading byte-order mark dropped), read by JSON.parse; undefined
 * when any of that fails or the top value is not a plain object.
 */
export function parseClientData(bytes: Uint8Array): object | undefined {
  if (bytes.length > maxBytes) return undefined;
  let data: unknown;
  try {
    data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
  } catch {
    return undefined;
  }
  return typeof data !== 'object' || data === null || Array.isArray(data) ? undefined : data;
}
