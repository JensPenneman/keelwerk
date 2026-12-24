import type { PrincipalKind } from './principal-kind.ts';

/** The five principal kinds (section 8.5). */
export const principalKinds: readonly PrincipalKind[] = [
  'anonymous',
  'user',
  'service',
  'operator',
  'system',
];
