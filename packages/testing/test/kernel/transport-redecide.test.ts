import type { RuleEntry } from '@keelwerk/core';
import { afterAll, describe, expect, test } from 'vitest';
import { conformanceApp } from '../../src/fixtures/index.ts';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { expectReproduces } from '../../src/replay/expect-reproduces.ts';
import { bea, callerOf, denyOver, started, unwrapped, withRule } from './support/transport-kit.ts';

const commandId = '00000000-0000-7000-8000-0000000000b1';
const reserveInput = (id: string) => ({ id });

afterAll(async () => {
  for (const runtime of started) await runtime.stop();
});

async function reservedOver(transport: string, rule: RuleEntry) {
  const runtime = await startTestRuntime(withRule(conformanceApp, rule), { tenants: ['acme'] });
  started.push(runtime);
  const call = callerOf(runtime);
  const book = await unwrapped<{ id: string }>(
    call('library.book.create', { title: 'Dune', isbn: '1', addedBy: 'bea' }, bea, transport),
  );
  await unwrapped(call('library.book.reserve', { id: book.id }, bea, transport, commandId));
  return { runtime, input: reserveInput(book.id) };
}

describe('a re-decide runs under the transport the original call was judged under', () => {
  test('a command over Y with a deny bound to X reproduces with no differences', async () => {
    const { runtime, input } = await reservedOver('y', denyOver('x'));
    const result = await expectReproduces(runtime, { commandId, input });
    expect(result.reproduced).toBe(true);
  });

  test('a given transport replaces the one the receipt kept', async () => {
    const { runtime, input } = await reservedOver('y', denyOver('x'));
    await expect(expectReproduces(runtime, { commandId, input, transport: null })).rejects.toThrow(
      /re-deciding library.book.reserve/,
    );
    const given = await expectReproduces(runtime, { commandId, input, transport: 'y' });
    expect(given.reproduced).toBe(true);
  });

  test("a receipt that keeps 'runtime' is re-decided under null, as a hook or control command ran", async () => {
    // No carrier gates under 'runtime': a receipt that says it was written by the runtime itself, so
    // the default is null (every deny bound to X applies); a given 'runtime' re-decides the call as it ran.
    const { runtime, input } = await reservedOver('runtime', denyOver('x'));
    await expect(expectReproduces(runtime, { commandId, input })).rejects.toThrow(
      /re-deciding library.book.reserve/,
    );
    const given = await expectReproduces(runtime, { commandId, input, transport: 'runtime' });
    expect(given.reproduced).toBe(true);
  });
});
