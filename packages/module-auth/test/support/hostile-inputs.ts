const bytes = (...values: number[]): Uint8Array => Uint8Array.from(values);
const array = (head: number[], count: number, item = 0): Uint8Array =>
  bytes(...head, ...new Array<number>(count).fill(item));

/** CBOR a parser must refuse: lengths past what fits, indefinite lengths, tags, floats, too deep, duplicate keys, bad UTF-8. */
export const hostileCbor: Readonly<Record<string, Uint8Array>> = {
  length2Pow32: bytes(0x5b, 0, 0, 0, 1, 0, 0, 0, 0),
  length2Pow53: bytes(0x7b, 0, 0x20, 0, 0, 0, 0, 0, 0),
  count2Pow32: bytes(0xbb, 0, 0, 0, 1, 0, 0, 0, 0),
  indefinite: bytes(0x9f, 0x01, 0xff),
  tag: bytes(0xc1, 0x01),
  float: bytes(0xfb, 0x3f, 0xf0, 0, 0, 0, 0, 0, 0),
  past2Pow53: bytes(0x1b, 0, 0x20, 0, 0, 0, 0, 0, 0),
  depthNine: bytes(...new Array<number>(8).fill(0x81), 0x80),
  items65: array([0x98, 65], 65),
  duplicateKey: bytes(0xa2, 0x01, 0x02, 0x01, 0x03),
  invalidUtf8: bytes(0x62, 0xc3, 0x28),
};

/** Client data a parser must refuse: too large, not JSON, not an object, wrong member types, bad UTF-8. */
export const hostileClientData: readonly Uint8Array[] = [
  new Uint8Array(3073).fill(0x20),
  new TextEncoder().encode('not json'),
  new TextEncoder().encode('[1]'),
  new TextEncoder().encode('{"type":1,"challenge":2,"origin":3}'),
  bytes(0x7b, 0xc3, 0x28, 0x7d),
];
