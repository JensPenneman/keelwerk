import { expect, test } from 'vitest';
import { tenantConfigSlotOf } from './tenant-config-slot-of.ts';

test('the slot joins module, backend and tenant with @', () => {
  expect(tenantConfigSlotOf('billing', 'b1', 't1')).toBe('billing@b1@t1');
  expect(tenantConfigSlotOf('mail.outbound', 'b2', 't9')).toBe('mail.outbound@b2@t9');
});
