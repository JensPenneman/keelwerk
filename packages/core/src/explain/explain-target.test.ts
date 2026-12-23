import { describe, expect, test } from 'vitest';
import type { PlacementHandle } from '../invoker/placement-handle.ts';
import type { NamespaceRef } from '../storage/namespace-ref.ts';
import type { ExplainEnvironment } from './explain-environment.ts';
import { explainTarget } from './explain-target.ts';

const namespace = { id: 'n' } as unknown as NamespaceRef;
const backend = {
  id: 'b',
  app: 'app',
  placementId: 'p',
  namespace,
  status: 'active',
  config: { knobs: { greeting: 'backend', size: 5 } },
};
const tenant = {
  id: 't',
  backendId: 'b',
  placementId: 'p',
  namespace,
  status: 'active',
  config: { knobs: { greeting: 'tenant' } },
};
const env = {
  options: {
    placement: () => ({}) as PlacementHandle,
    directory: {
      backend: async (id: string) => (id === 'b' ? backend : undefined),
      tenant: async (id: string) => (id === 't' ? tenant : undefined),
    },
  },
} as unknown as ExplainEnvironment;

describe('explainTarget configuration', () => {
  test('a tenant target reads the tenant’s overrides over the backend’s', async () => {
    const target = await explainTarget(env, { tenant: 't' });
    expect(target.backendConfig).toEqual({ knobs: { greeting: 'tenant', size: 5 } });
  });

  test('a backend target never sees a tenant’s value', async () => {
    const target = await explainTarget(env, { backend: 'b' });
    expect(target.backendConfig).toBe(backend.config);
  });
});
