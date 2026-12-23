import { describe, expect, test } from 'vitest';
import type { StandardSchemaV1 } from '../../fields/standard-schema-v1.ts';
import { core } from '../module.ts';
import { discardJob } from './discard-job.ts';
import { replayJob } from './replay-job.ts';

const commands = [
  { action: replayJob, name: 'replayJob', output: 'replayed' },
  { action: discardJob, name: 'discardJob', output: 'discarded' },
] as const;

interface CommandSpec {
  readonly scope: string;
  readonly principal: string;
  readonly decide: () => never;
  readonly input: StandardSchemaV1;
  readonly output: { readonly fields: Record<string, unknown> };
}

describe.each(commands)('core.$name', ({ action, name, output }) => {
  const spec = action.spec as CommandSpec;

  test('is a deployment-scope operator command', () => {
    expect(action.ref).toBe(`core.${name}`);
    expect(spec.scope).toBe('deployment');
    expect(spec.principal).toBe('operator');
    expect(core.actions[name]).toBe(action);
  });

  test('its decide is never reached: it throws not_implemented', () => {
    expect(spec.decide).toThrow(
      expect.objectContaining({
        code: 'core.not_implemented',
        message: `core.${name} is answered by the runtime.`,
      }),
    );
  });

  test('answers one boolean and is mounted with an allow rule for operators only', () => {
    expect(Object.keys(spec.output.fields)).toEqual([output]);
    const rule = core.policies[name].operators;
    expect(rule.spec).toMatchObject({ effect: 'allow', principal: 'operator' });
  });

  test('input: id is 1 to 19 digits without a leading zero, namespace is optional', async () => {
    const accepts = async (input: unknown) =>
      ((await spec.input['~standard'].validate(input)) as { issues?: unknown }).issues ===
      undefined;
    expect(await accepts({ id: '1' })).toBe(true);
    expect(await accepts({ id: '9'.repeat(19), namespace: 'billing' })).toBe(true);
    expect(await accepts({ id: '0' })).toBe(false);
    expect(await accepts({ id: '01' })).toBe(false);
    expect(await accepts({ id: '1'.repeat(20) })).toBe(false);
    expect(await accepts({ id: 'a1' })).toBe(false);
    expect(await accepts({ id: '1', namespace: '' })).toBe(false);
    expect(await accepts({ id: '1', namespace: 'x'.repeat(201) })).toBe(false);
    expect(await accepts({ id: '1', namespace: 'x'.repeat(200) })).toBe(true);
  });
});
