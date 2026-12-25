import type { Registry } from './registry.ts';

/**
 * Why a resolver filled into `core.principalResolvers` may not run, or `undefined` when it may: an
 * entity names it as its `principal`, it says that its principals stand for no row (`rows: null`), or
 * the core fills it (section 8.5). An erasure finds the principals of a subject by these entities.
 */
export function undeclaredResolver(
  registry: Pick<Registry, 'entities'>,
  module: string,
  resolver: unknown,
): string | undefined {
  if (module === 'core' || typeof resolver !== 'object' || resolver === null) return undefined;
  if (Reflect.get(resolver, 'rows') === null) return undefined;
  const id: unknown = Reflect.get(resolver, 'id');
  for (const { descriptor } of registry.entities.values()) {
    if (descriptor.principal !== undefined && descriptor.principal === id) return undefined;
  }
  return `No entity names the principal resolver '${String(id)}' of '${module}' as its principal: declare \`principal: '${String(id)}'\` on the entity whose rows are its principals, or \`rows: null\` on the resolver when they stand for no row.`;
}
