import { expect } from 'vitest';
import type { Checked, PasskeyCheck } from '../../src/lib/checked.ts';
import { seededRandom } from './seeded-random.ts';

/** The names of the checks a passkey parser may answer with. */
const checks: readonly string[] = [
  'clientData',
  'clientData.type',
  'challenge',
  'origin',
  'crossOrigin',
  'topOrigin',
  'authData',
  'rpIdHash',
  'flags.up',
  'flags.uv',
  'flags.bs',
  'flags.at',
  'credentialId',
  'cose',
  'algorithm',
  'attestation',
  'duplicate',
  'cbor',
  'encoding',
  'tooMany',
  'userHandle',
  'flags.be',
  'signature',
  'counter',
] satisfies readonly PasskeyCheck[];

/** Every truncation, and the seeded mutations: a bit flipped, a byte changed, inserted or deleted, a large length written. */
export function variants(
  source: Uint8Array,
  seed: number,
): { readonly truncated: Uint8Array[]; readonly mutated: Uint8Array[] } {
  const random = seededRandom(seed);
  const below = (limit: number): number => Math.floor(random() * limit);
  const truncated = Array.from({ length: source.length }, (_, length) => source.slice(0, length));
  const mutated = Array.from({ length: 1000 }, () => {
    const copy = Array.from(source);
    const at = below(copy.length);
    const kind = below(5);
    if (kind === 0) copy[at] = (copy[at] ?? 0) ^ (1 << below(8));
    else if (kind === 1) copy[at] = below(256);
    else if (kind === 2) copy.splice(at, 0, below(256));
    else if (kind === 3) copy.splice(at, 1);
    else
      copy.splice(at, 4, 0x1b, ...[255, 255, 255, 255, 255, 255, 255, 255].slice(0, 1 + below(8)));
    return Uint8Array.from(copy);
  });
  return { truncated, mutated };
}

export function checkAnswered(run: () => Checked<unknown>): string {
  const result = run();
  if (result.ok) return 'ok';
  expect(checks).toContain(result.check);
  return result.check;
}
