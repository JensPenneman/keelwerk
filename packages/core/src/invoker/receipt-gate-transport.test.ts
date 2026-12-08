import { describe, expect, test } from 'vitest';
import { receiptGateTransport } from './receipt-gate-transport.ts';

describe('receiptGateTransport', () => {
  test("the kernel's own names read as null, the value the gate used", () => {
    expect(receiptGateTransport('job')).toBeNull();
    expect(receiptGateTransport('runtime')).toBeNull();
  });

  test('any other transport is the one the call came in on', () => {
    expect(receiptGateTransport('http')).toBe('http');
    expect(receiptGateTransport('rest')).toBe('rest');
    expect(receiptGateTransport('Job')).toBe('Job');
    expect(receiptGateTransport('')).toBe('');
  });
});
