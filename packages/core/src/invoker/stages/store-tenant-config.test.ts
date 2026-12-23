import { beforeEach, describe, expect, test, vi } from 'vitest';
import { user } from '../../../test/invoker/invoker-kit.ts';
import { field } from '../../fields/field.ts';
import { shape } from '../../fields/shape.ts';
import type { Scope } from '../../storage/scope.ts';
import { checkConfigNotice } from '../../write-path/check-config-notice.ts';
import type { InvokerEnv } from '../invoker-env.ts';
import type { ScopeTarget } from '../scope-target.ts';
import { storeTenantConfig } from './store-tenant-config.ts';

vi.mock('../../write-path/check-config-notice.ts', () => ({
  checkConfigNotice: vi.fn(() => Promise.resolve()),
}));

describe('storeTenantConfig, the notice row (G10)', () => {
  const now = Temporal.Instant.from('2026-01-01T00:00:00Z');
  const tenant: Scope = { level: 'tenant', backendId: 'b1', tenantId: 't1' };
  const principal = user('ada');
  const registry = { entities: new Map() };
  const calls: string[] = [];
  const opened: unknown[] = [];
  const read = vi.fn((_id: string) =>
    Promise.resolve(undefined as { expiresAt: Temporal.Instant } | undefined),
  );
  const put = vi.fn((_change: unknown) => {
    calls.push('put');
    return Promise.resolve();
  });
  const target = {
    scope: tenant,
    namespace: 'ns-acme-41',
    handle: {
      adapter: {
        unit: (_ns: unknown, _scope: unknown, fn: (unit: unknown) => unknown, options: unknown) => {
          opened.push(options);
          return Promise.resolve(fn({ receipts: { get: read } }));
        },
      },
    },
  } as unknown as ScopeTarget;
  const env = {
    options: { clock: { now: () => now }, tenantConfigs: { put } },
    rulesOf: () => [],
  } as unknown as InvokerEnv;
  const store = () =>
    storeTenantConfig(env, {
      action: { ref: 'mail.config.set', module: 'mail', entity: 'mail.config' } as never,
      value: { values: { region: 'eu', apiKey: 'made-up' } },
      invocation: {
        requestId: 'req-1',
        carrier: { transport: 'test' },
        commandId: '0190a2b3-c4d5-7e6f-8a9b-0c1d2e3f4a5b',
      } as never,
      session: { principal } as never,
      target,
      shape: shape({ apiKey: field.secret().optional(), region: field.string().optional() }),
      registry: registry as never,
      flags: undefined,
    });

  beforeEach(() => {
    calls.length = 0;
    opened.length = 0;
    put.mockClear();
    read.mockReset();
    read.mockResolvedValue(undefined);
    vi.mocked(checkConfigNotice).mockReset();
    vi.mocked(checkConfigNotice).mockImplementation(() => {
      calls.push('notice');
      return Promise.resolve();
    });
  });

  test("the rules judge the notice row in the receipt's unit, before the put", async () => {
    expect(await store()).toMatchObject({ replayOnly: false });
    expect(calls).toEqual(['notice', 'put']);
    expect(opened).toEqual([{ readOnly: true }]);
    expect(vi.mocked(checkConfigNotice).mock.calls[0]?.[0]).toMatchObject({
      registry,
      action: { ref: 'mail.config.set' },
      principal,
      scope: tenant,
      transport: 'test',
      fields: ['apiKey', 'region'],
      now,
    });
  });

  test('a refusal of the notice row stores nothing', async () => {
    vi.mocked(checkConfigNotice).mockRejectedValueOnce(new Error('forbidden'));
    await expect(store()).rejects.toThrow('forbidden');
    expect(put).not.toHaveBeenCalled();
  });

  test('a live receipt is answered without judging the notice row again', async () => {
    read.mockResolvedValue({ expiresAt: now.add({ seconds: 1 }) });
    expect(await store()).toMatchObject({ replayOnly: true });
    expect(checkConfigNotice).not.toHaveBeenCalled();
    expect(put).not.toHaveBeenCalled();
  });
});
