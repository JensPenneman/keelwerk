import type { PackageCategory } from './package-category.ts';

/** The category of every directory under `packages/`; one entry per directory, keys sorted. */
export const packageCategories: Readonly<Record<string, PackageCategory>> = {
  'adapter-postgres': 'storage',
  'biome-config': 'clients-and-tooling',
  cli: 'clients-and-tooling',
  client: 'clients-and-tooling',
  core: 'kernel',
  data: 'storage',
  'docs-site': 'clients-and-tooling',
  events: 'runtime-services',
  live: 'runtime-services',
  'module-accounts': 'modules',
  'module-api-keys': 'modules',
  'module-audit': 'modules',
  'module-auth': 'modules',
  'module-members': 'modules',
  testing: 'clients-and-tooling',
  'transport-graphql': 'transports',
  'transport-http': 'transports',
  'transport-orpc': 'transports',
  'transport-rest': 'transports',
  'transport-trpc': 'transports',
  'type-budgets': 'clients-and-tooling',
};
