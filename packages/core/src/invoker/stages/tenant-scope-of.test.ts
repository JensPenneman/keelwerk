import { describe, expect, test } from 'vitest';
import type { NamespaceRef } from '../../storage/namespace-ref.ts';
import type { BackendRecord } from '../backend-record.ts';
import type { InvokerEnv } from '../invoker-env.ts';
import type { PlacementHandle } from '../placement-handle.ts';
import type { TenantRecord } from '../tenant-record.ts';
import { tenantScopeOf } from './tenant-scope-of.ts';

const namespace = { id: 'n' } as unknown as NamespaceRef;
const env = {
  appOf: () => ({}),
  options: { placement: () => ({}) as PlacementHandle },
} as unknown as InvokerEnv;
const backend: BackendRecord = {
  id: 'b',
  app: 'app',
  placementId: 'p',
  namespace,
  status: 'active',
  config: { knobs: { greeting: 'backend', size: 5 } },
};
const tenant: TenantRecord = {
  id: 't',
  backendId: 'b',
  placementId: 'p',
  namespace,
  status: 'active',
  config: { knobs: { greeting: 'tenant' } },
};

describe('tenantScopeOf configuration', () => {
  test('a tenant scope reads the tenant’s overrides over the backend’s', () => {
    expect(tenantScopeOf(env, backend, tenant, 'hostname').backendConfig).toEqual({
      knobs: { greeting: 'tenant', size: 5 },
    });
  });

  test('a tenant without overrides reads the backend’s configuration', () => {
    const { config: _config, ...plain } = tenant;
    expect(tenantScopeOf(env, backend, plain, 'hostname').backendConfig).toBe(backend.config);
  });

  test('a backend scope never sees a tenant’s value', () => {
    expect(tenantScopeOf(env, backend, null, 'hostname').backendConfig).toBe(backend.config);
  });
});
