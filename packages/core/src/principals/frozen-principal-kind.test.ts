import { expect, test } from 'vitest';
import { systemPrincipalOf } from '../effects/system-principal-of.ts';
import { placeholderPrincipal } from '../invoker/edge/placeholder-principal.ts';
import { frozenPrincipal } from './frozen-principal.ts';

const placeholder = placeholderPrincipal({ level: 'tenant', backendId: 'b1', tenantId: 't1' });

test('a principal whose kind is none of the five is refused where it is frozen (section 8.5)', () => {
  const system = systemPrincipalOf('reason', placeholder);
  expect(() => frozenPrincipal({ ...system, kind: 'robot' } as never)).toThrow('"kind"');
  expect(frozenPrincipal({ ...system }).kind).toBe('system');
});
