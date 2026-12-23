import {
  defineApp,
  defineModule,
  defineModuleBase,
  defineRule,
  field,
  shape,
} from '@keelwerk/core';
import { beforeEach, describe, expect, test } from 'vitest';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { testPrincipal } from '../../src/harness/test-principal.ts';
import { tenantAddress } from '../../src/replay/tenant-address.ts';
import { boot, commandId, onlyRow, resetKit, text } from './support/tenant-config-kit.ts';

beforeEach(resetKit);

const base = defineModuleBase({
  id: 'knobs',
  version: '0.1.0',
  config: shape({ signingKey: field.secret().optional() }),
  configAccess: { level: 'tenant', edit: 'policy' },
});
const knobs = defineModule(base, {
  actions: {},
  policies: {
    config: {
      open: defineRule(base, base.entities.config, {
        effect: 'allow',
        actions: ['get', 'set'],
        principal: 'user',
      }),
    },
  },
});

describe('a configuration change runs at once (G10)', () => {
  test.each(['async', 'either'] as const)(
    'an execution override %s on <m>.config.set does not compose',
    (execution) => {
      expect(() =>
        defineApp({
          id: 'tenant-config-execution',
          modules: [knobs] as const,
          execution: { 'knobs.config.set': execution },
        }),
      ).toThrow(/knobs\.config\.set/);
    },
  );

  test('a set that prefers async answers at once and leaves no job that holds its secret', async () => {
    const runtime = await boot();
    const outcome = await runtime.invoker.invoke({
      action: 'knobs.config.set',
      input: { values: { signingKey: 'plain-secret-99' } },
      carrier: testCarrier(runtime.tenants.acme, testPrincipal('ada')),
      requestId: crypto.randomUUID(),
      signal: new AbortController().signal,
      commandId: commandId(61),
      prefer: 'async',
    });
    expect(outcome).toMatchObject({ ok: true, value: { fields: ['signingKey'] } });
    const { namespace, scope } = tenantAddress(runtime, 'acme');
    const taken = await runtime.adapter.unit(namespace, scope, async (unit) => {
      await unit.jobs.promote('commands', 10);
      return unit.jobs.take('commands', 'probe.taker', {
        limit: 50,
        capabilitySets: [''],
        maxRevision: 100,
        leaseMs: 1_000,
      });
    });
    expect(taken.jobs).toEqual([]);
    expect(text(await onlyRow(runtime))).not.toContain('plain-secret-99');
  });
});
