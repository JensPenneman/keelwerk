import { sha256 } from '@keelwerk/core/crypto';

const digestBytes = 32;

/** SHA-256 as bytes, read from the hexadecimal text of core's `sha256`. */
export function sha256Bytes(data: string | Uint8Array): Uint8Array {
  const hex = sha256(data);
  const bytes = new Uint8Array(digestBytes);
  for (let index = 0; index < digestBytes; index += 1) {
    bytes[index] = Number.parseInt(hex.slice(index * 2, index * 2 + 2), 16);
  }
  return bytes;
}
