import { describe, expect, test } from 'vitest';
import { refuseReservedCommandId } from '../ids/refuse-reserved-command-id.ts';
import { tenantConfigCommandId } from './tenant-config-command-id.ts';

describe('the command id of the control step of a tenant configuration change', () => {
  test('the id is kernel:config:<64 hex>:put', () => {
    expect(tenantConfigCommandId('t1', 'c1')).toMatch(/^kernel:config:[0-9a-f]{64}:put$/);
  });

  test('the same tenant and command id give the same id', () => {
    expect(tenantConfigCommandId('t1', 'c1')).toBe(tenantConfigCommandId('t1', 'c1'));
  });

  test('another tenant or another command id gives another id', () => {
    const ids = [
      tenantConfigCommandId('t1', 'c1'),
      tenantConfigCommandId('t2', 'c1'),
      tenantConfigCommandId('t1', 'c2'),
      tenantConfigCommandId('t1c', '1'),
    ];
    expect(new Set(ids).size).toBe(4);
  });

  test('a caller cannot send it: refuseReservedCommandId refuses it', () => {
    expect(() => refuseReservedCommandId(tenantConfigCommandId('t1', 'c1'))).toThrow(
      expect.objectContaining({ kind: 'validation', code: 'core.command_id_reserved' }),
    );
  });
});
