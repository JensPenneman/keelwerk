import { expect, test, vi } from 'vitest';
import type { QueueSource } from './queue-source.ts';
import { resolveJobReference } from './resolve-job-reference.ts';

function sourceOf(id: string, unit: () => unknown): QueueSource {
  return {
    namespace: { id },
    handle: { adapter: { unit } },
  } as unknown as QueueSource;
}

test('refuses an id that is no job id before any read', async () => {
  const unit = vi.fn(() => {
    throw new Error('read');
  });
  const sources = [sourceOf('ns1', unit)];
  for (const id of ['0', '01', '9223372036854775808', '']) {
    await expect(resolveJobReference(sources, { id })).rejects.toMatchObject({
      kind: 'validation',
    });
    await expect(resolveJobReference(sources, { namespace: 'ns1', id })).rejects.toMatchObject({
      kind: 'validation',
    });
  }
  expect(unit).not.toHaveBeenCalled();
});

test('an unknown namespace is not_found', async () => {
  await expect(
    resolveJobReference([sourceOf('ns1', vi.fn())], { namespace: 'nope', id: '1' }),
  ).rejects.toMatchObject({ kind: 'not_found' });
});
