import { describe, expect, test } from 'vitest';
import type { StandardSchemaV1 } from '../../fields/standard-schema-v1.ts';
import { core } from '../module.ts';
import { consumerList } from './consumer-list.ts';
import { unparkStream } from './unpark-stream.ts';

const actions = [
  {
    action: consumerList,
    name: 'consumerList',
    reason: 'Operators list consumers and parked streams.',
  },
  { action: unparkStream, name: 'unparkStream', reason: 'Operators unpark parked streams.' },
] as const;

interface ActionSpec {
  readonly scope: string;
  readonly principal: string;
  readonly decide?: () => never;
  readonly read?: () => never;
  readonly input: StandardSchemaV1;
}

describe.each(actions)('core.$name', ({ action, name, reason }) => {
  const spec = action.spec as unknown as ActionSpec;

  test('is a deployment-scope operator action mounted in the core', () => {
    expect(action.ref).toBe(`core.${name}`);
    expect(spec.scope).toBe('deployment');
    expect(spec.principal).toBe('operator');
    expect(core.actions[name]).toBe(action);
  });

  test('its read or decide is never reached: it throws not_implemented', () => {
    expect(spec.read ?? spec.decide).toThrow(
      expect.objectContaining({
        code: 'core.not_implemented',
        message: `core.${name} is answered by the runtime.`,
      }),
    );
  });

  test('is mounted with an allow rule for operators only, with its reason', () => {
    const rule = core.policies[name].operators;
    expect(rule.spec).toMatchObject({ effect: 'allow', principal: 'operator', reason });
  });
});

describe('core.unparkStream input', () => {
  const spec = unparkStream.spec as unknown as ActionSpec;
  const accepts = async (input: unknown) =>
    ((await spec.input['~standard'].validate(input)) as { issues?: unknown }).issues === undefined;
  const full = {
    consumer: 'c'.repeat(200),
    namespace: 'billing',
    scopeId: '3f2b8c1e-9d4a-4e6b-8a1c-5d7e9f0a1b2c',
    streamType: 'order',
    streamId: '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
  };

  test('consumer, namespace and stream type are 1 to 200 characters, scope id and stream id are lowercase uuids, nothing is optional', async () => {
    expect(await accepts(full)).toBe(true);
    for (const key of ['consumer', 'namespace', 'streamType'] as const) {
      expect(await accepts({ ...full, [key]: 'x'.repeat(200) })).toBe(true);
      expect(await accepts({ ...full, [key]: '' })).toBe(false);
      expect(await accepts({ ...full, [key]: 'x'.repeat(201) })).toBe(false);
    }
    expect(await accepts({ ...full, scopeId: 'not-a-uuid' })).toBe(false);
    expect(await accepts({ ...full, streamId: full.streamId.toUpperCase() })).toBe(false);
    const { namespace: _namespace, ...withoutNamespace } = full;
    expect(await accepts(withoutNamespace)).toBe(false);
  });
});
