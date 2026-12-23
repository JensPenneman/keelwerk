import { beforeEach, describe, expect, test, vi } from 'vitest';
import type { ControlStore } from './control-store.ts';
import { runControlCommand } from './run-control-command.ts';

const seam = vi.hoisted(() => ({ inputs: [] as Record<string, unknown>[] }));
vi.mock('../pipeline/run-command.ts', () => ({
  runCommand: (input: Record<string, unknown>) => {
    seam.inputs.push(input);
    return Promise.resolve({});
  },
}));

const store = {
  registry: { modules: new Map(), entities: new Map(), rules: new Map() },
  writer: { build: { id: 'b', revision: 1 }, hybridClock: {} },
  capabilities: { processes: 'single' },
} as unknown as ControlStore;
const decide = () => [];

describe('runControlCommand, the fingerprint input', () => {
  beforeEach(() => {
    seam.inputs.length = 0;
  });

  test('the fingerprint input reaches runCommand', async () => {
    const fingerprintInput = { module: 'mail', values: { region: 'eu' } };
    await runControlCommand(store, 'x', decide, undefined, { commandId: 'c1', fingerprintInput });
    expect(seam.inputs[0]?.fingerprintInput).toEqual(fingerprintInput);
    expect(seam.inputs[0]?.input).toEqual({});
    expect(seam.inputs[0]?.commandId).toBe('c1');
  });

  test('without it the run carries no fingerprintInput', async () => {
    await runControlCommand(store, 'x', decide, undefined, { commandId: 'c1' });
    expect(seam.inputs[0]).not.toHaveProperty('fingerprintInput');
  });
});
