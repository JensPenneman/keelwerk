function isPlain(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * The backend's configuration with the tenant's overrides merged over it per module (G10): the
 * tenant's members win, the others stay the backend's. `core` is never merged. Without an override
 * the backend's object itself is answered.
 */
export function mergeTenantConfig(
  backend: Readonly<Record<string, unknown>> | undefined,
  tenant: Readonly<Record<string, Readonly<Record<string, unknown>>>> | undefined,
): Readonly<Record<string, unknown>> | undefined {
  const overridden = Object.entries(tenant ?? {})
    .filter(([module]) => module !== 'core')
    .map(([module, values]) => {
      const base = backend?.[module];
      return [module, { ...(isPlain(base) ? base : {}), ...values }] as const;
    });
  if (overridden.length === 0) return backend;
  return { ...backend, ...Object.fromEntries(overridden) };
}
