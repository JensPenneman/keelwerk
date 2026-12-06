import { describe, expect, it } from 'vitest';
import { readCbor } from '../src/lib/read-cbor.ts';

const bytes = (...values: number[]): Uint8Array => Uint8Array.from(values);

function item(value: Uint8Array, offset = 0) {
  const read = readCbor(value, offset);
  if (!read.ok) throw new Error(`refused at ${read.check}`);
  return read.value;
}

function nested(depth: number): Uint8Array {
  return bytes(...Array.from({ length: depth - 1 }, () => 0x81), 0x80);
}

describe('readCbor', () => {
  it('reads integers, byte and text strings, arrays, maps and simple values, and where they end', () => {
    expect(item(bytes(0x00))).toEqual({ item: 0, end: 1 });
    expect(item(bytes(0x18, 0x18))).toEqual({ item: 24, end: 2 });
    expect(item(bytes(0x19, 0x01, 0xf4))).toEqual({ item: 500, end: 3 });
    expect(item(bytes(0x1a, 0x00, 0x01, 0x00, 0x00))).toEqual({ item: 65536, end: 5 });
    expect(item(bytes(0x20))).toEqual({ item: -1, end: 1 });
    expect(item(bytes(0x38, 0x18))).toEqual({ item: -25, end: 2 });
    expect(item(bytes(0x1b, 0, 0x1f, 255, 255, 255, 255, 255, 255)).item).toBe(2 ** 53 - 1);
    expect(item(bytes(0x3b, 0, 0x1f, 255, 255, 255, 255, 255, 254)).item).toBe(-(2 ** 53 - 1));
    expect(item(bytes(0x43, 1, 2, 3))).toEqual({ item: bytes(1, 2, 3), end: 4 });
    expect(item(bytes(0x63, 0x61, 0x62, 0x63))).toEqual({ item: 'abc', end: 4 });
    expect(item(bytes(0x62, 0xc3, 0xa9))).toEqual({ item: 'é', end: 3 });
    expect(item(bytes(0x83, 1, 2, 3))).toEqual({ item: [1, 2, 3], end: 4 });
    expect(item(bytes(0xa2, 0x01, 0x02, 0x61, 0x61, 0x03))).toEqual({
      item: new Map<number | string, number>([
        [1, 2],
        ['a', 3],
      ]),
      end: 6,
    });
    expect([0xf4, 0xf5, 0xf6].map((byte) => item(bytes(byte)).item)).toEqual([false, true, null]);
    expect(item(bytes(0x01, 0xff))).toEqual({ item: 1, end: 1 });
    expect(item(bytes(0xff, 0x05), 1)).toEqual({ item: 5, end: 2 });
    expect(item(nested(8)).end).toBe(8);
    expect(item(bytes(0x98, 64, ...new Array<number>(64).fill(0))).end).toBe(66);
  });

  it('refuses indefinite lengths, tags, floats, undefined, duplicate keys, depth 9, 65 items, long headers, unsafe integers, bad UTF-8', () => {
    const refused: Readonly<Record<string, Uint8Array>> = {
      indefiniteArray: bytes(0x9f, 0x01, 0xff),
      indefiniteBytes: bytes(0x5f, 0x41, 0x01, 0xff),
      indefiniteMap: bytes(0xbf, 0x01, 0x02, 0xff),
      tag: bytes(0xc1, 0x01),
      half: bytes(0xf9, 0x3c, 0x00),
      single: bytes(0xfa, 0x3f, 0x80, 0, 0),
      double: bytes(0xfb, 0x3f, 0xf0, 0, 0, 0, 0, 0, 0),
      undefinedValue: bytes(0xf7),
      otherSimple: bytes(0xf0),
      twoByteSimple: bytes(0xf8, 0x20),
      duplicateKey: bytes(0xa2, 0x01, 0x02, 0x01, 0x03),
      depthNine: nested(9),
      sixtyFiveItems: bytes(0x98, 65, ...new Array<number>(65).fill(0)),
      sixtyFiveEntries: bytes(0xb8, 65, ...new Array<number>(130).fill(0)),
      bytesOf2Pow32: bytes(0x5b, 0, 0, 0, 1, 0, 0, 0, 0),
      textOf2Pow53: bytes(0x7b, 0, 0x20, 0, 0, 0, 0, 0, 0),
      arrayOf2Pow32: bytes(0x9b, 0, 0, 0, 1, 0, 0, 0, 0),
      mapOfHugeCount: bytes(0xbb, 255, 255, 255, 255, 255, 255, 255, 255),
      bytesPastTheEnd: bytes(0x43, 1, 2),
      arrayPastTheEnd: bytes(0x83, 1, 2),
      shortHead: bytes(0x1a, 0, 0),
      reservedInfo: bytes(0x1c),
      unsignedPast2Pow53: bytes(0x1b, 0, 0x20, 0, 0, 0, 0, 0, 0),
      negativePast2Pow53: bytes(0x3b, 0, 0x1f, 255, 255, 255, 255, 255, 255),
      invalidUtf8: bytes(0x62, 0xc3, 0x28),
      lonelyContinuation: bytes(0x61, 0xff),
      byteStringKey: bytes(0xa1, 0x41, 0x00, 0x01),
      missingValue: bytes(0xa1, 0x01),
      empty: bytes(),
    };
    for (const [name, value] of Object.entries(refused)) {
      expect(readCbor(value, 0), name).toEqual({ ok: false, check: 'cbor' });
    }
    expect(readCbor(bytes(0x01), 1)).toEqual({ ok: false, check: 'cbor' });
    expect(readCbor(bytes(0x01), -1)).toEqual({ ok: false, check: 'cbor' });
  });
});
