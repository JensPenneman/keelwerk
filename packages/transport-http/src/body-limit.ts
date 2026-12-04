import { coreError } from '@keelwerk/core/http';
import type { BodyBudget } from './body-budget.ts';

function tooMany() {
  return coreError('core.unavailable', {
    message: 'The server is reading too many request bodies; try again shortly.',
    retryAfter: 1,
  });
}

/**
 * Reads a request body of at most `maxBytes`; a larger one is `validation` with
 * `core.payload_too_large` (section 16.4.11). The declared length is checked first, the stream
 * is counted as well because the header can be absent or false. With a `budget`, a declared length
 * that exceeds what is left is refused at once, and the bytes are taken from it as they arrive (a
 * sender that sends nothing holds nothing) and given back when the read ends however it ends; a
 * body that does not fit is `core.unavailable`.
 */
export async function bodyLimit(
  request: Request,
  maxBytes: number,
  budget?: BodyBudget,
): Promise<Uint8Array<ArrayBuffer>> {
  const declared = Number(request.headers.get('content-length') ?? 0);
  if (Number.isFinite(declared) && declared > maxBytes) {
    await request.body?.cancel();
    throw coreError('core.payload_too_large');
  }
  if (request.body === null) {
    return new Uint8Array();
  }
  let held = 0;
  try {
    if (budget !== undefined && declared > budget.left()) {
      await request.body.cancel();
      throw tooMany();
    }
    const reader = request.body.getReader();
    const chunks: Uint8Array[] = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        throw coreError('core.payload_too_large');
      }
      if (budget !== undefined && total > held) {
        if (!budget.take(total - held)) {
          await reader.cancel();
          throw tooMany();
        }
        held = total;
      }
      chunks.push(value);
    }
    const bytes = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return bytes;
  } finally {
    budget?.give(held);
  }
}
