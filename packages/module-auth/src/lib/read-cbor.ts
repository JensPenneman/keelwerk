import type { Checked } from './checked.ts';

const maxContainerDepth = 8;
const maxItems = 64;
const unsignedMajor = 0;
const negativeMajor = 1;
const bytesMajor = 2;
const textMajor = 3;
const arrayMajor = 4;
const mapMajor = 5;
const simpleMajor = 7;
const simpleValues: Readonly<Record<number, boolean | null>> = { 20: false, 21: true, 22: null };

interface Head {
  readonly major: number;
  readonly argument: number;
  readonly next: number;
}

function readHead(bytes: Uint8Array, at: number): Head | undefined {
  const first = bytes[at];
  if (first === undefined) return undefined;
  const info = first & 31;
  const major = first >> 5;
  if (info < 24) return { major, argument: info, next: at + 1 };
  if (info > 27) return undefined;
  const width = 2 ** (info - 24);
  if (bytes.length - (at + 1) < width) return undefined;
  let argument = 0;
  for (let index = 0; index < width; index += 1) {
    argument = argument * 256 + (bytes[at + 1 + index] ?? 0);
  }
  // Past 2^53 - 1 the sum has been rounded, but it is still past the limit.
  return Number.isSafeInteger(argument) ? { major, argument, next: at + 1 + width } : undefined;
}

function readItem(bytes: Uint8Array, at: number, depth: number): CborRead | undefined {
  const first = bytes[at];
  if (first === undefined) return undefined;
  if (first >> 5 === simpleMajor) {
    const simple = simpleValues[first & 31];
    return simple === undefined ? undefined : { item: simple, end: at + 1 };
  }
  const head = readHead(bytes, at);
  if (head === undefined) return undefined;
  const { major, argument, next } = head;
  if (major === unsignedMajor) return { item: argument, end: next };
  if (major === negativeMajor) {
    return Number.isSafeInteger(-1 - argument) ? { item: -1 - argument, end: next } : undefined;
  }
  const remaining = bytes.length - next;
  if (major === bytesMajor || major === textMajor) {
    if (argument > remaining) return undefined;
    const slice = bytes.slice(next, next + argument);
    if (major === bytesMajor) return { item: slice, end: next + argument };
    try {
      // The text is the bytes, a byte-order mark included.
      // biome-ignore lint/style/useNamingConvention: the option name of TextDecoder
      const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(slice);
      return { item: text, end: next + argument };
    } catch {
      return undefined;
    }
  }
  if (major !== arrayMajor && major !== mapMajor) return undefined;
  const perItem = major === mapMajor ? 2 : 1;
  if (depth >= maxContainerDepth || argument > maxItems || argument * perItem > remaining) {
    return undefined;
  }
  const items: CborValue[] = [];
  const entries = new Map<number | string, CborValue>();
  let end = next;
  for (let index = 0; index < argument; index += 1) {
    const read = readItem(bytes, end, depth + 1);
    if (read === undefined) return undefined;
    end = read.end;
    if (major === arrayMajor) {
      items.push(read.item);
      continue;
    }
    if (typeof read.item !== 'number' && typeof read.item !== 'string') return undefined;
    if (entries.has(read.item)) return undefined;
    const value = readItem(bytes, end, depth + 1);
    if (value === undefined) return undefined;
    end = value.end;
    entries.set(read.item, value.item);
  }
  return { item: major === arrayMajor ? items : entries, end };
}

/** The CBOR (RFC 8949) values a passkey answer holds. */
export type CborValue =
  | number
  | string
  | boolean
  | null
  | Uint8Array
  | readonly CborValue[]
  | ReadonlyMap<number | string, CborValue>;

/** One decoded item and the offset just after it. */
export interface CborRead {
  readonly item: CborValue;
  readonly end: number;
}

/**
 * One CBOR item at `offset`, and where it ends. Only what WebAuthn sends is read: integers up to
 * 2^53 - 1, byte and text strings, arrays, maps with integer or text keys, and false, true and null.
 * Refused as `cbor`: indefinite lengths, tags, floats, other simple values, duplicate keys, invalid
 * UTF-8, more than 64 items in one array or map, more than 8 levels of arrays and maps, and a
 * length past the end of the bytes. Every item takes at least one byte and each length is compared
 * with the bytes that remain before anything is read, so the work is bounded by the input.
 */
export function readCbor(bytes: Uint8Array, offset: number): Checked<CborRead> {
  const read = readItem(bytes, offset, 0);
  return read === undefined ? { ok: false, check: 'cbor' } : { ok: true, value: read };
}
