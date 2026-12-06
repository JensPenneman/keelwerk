import type { CborValue } from '../../src/lib/read-cbor.ts';

function head(major: number, length: number): number[] {
  if (length < 24) return [(major << 5) | length];
  if (length < 256) return [(major << 5) | 24, length];
  if (length < 65536) return [(major << 5) | 25, length >> 8, length & 255];
  return [
    (major << 5) | 26,
    (length >>> 24) & 255,
    (length >>> 16) & 255,
    (length >>> 8) & 255,
    length & 255,
  ];
}

/** CBOR with definite lengths and the shortest heads, for the tests' fixed bytes and the soft authenticator. */
export function encodeCbor(value: CborValue): Uint8Array {
  if (value === false) return Uint8Array.of(0xf4);
  if (value === true) return Uint8Array.of(0xf5);
  if (value === null) return Uint8Array.of(0xf6);
  if (typeof value === 'number') {
    return Uint8Array.from(value >= 0 ? head(0, value) : head(1, -1 - value));
  }
  if (typeof value === 'string') {
    const text = new TextEncoder().encode(value);
    return Uint8Array.from([...head(3, text.length), ...text]);
  }
  if (value instanceof Uint8Array) return Uint8Array.from([...head(2, value.length), ...value]);
  if (value instanceof Map) {
    const parts = [...value].flatMap(([key, item]) => [encodeCbor(key), encodeCbor(item)]);
    return Uint8Array.from([...head(5, value.size), ...parts.flatMap((part) => [...part])]);
  }
  const items = (value as readonly CborValue[]).flatMap((item) => [...encodeCbor(item)]);
  return Uint8Array.from([...head(4, (value as readonly CborValue[]).length), ...items]);
}
