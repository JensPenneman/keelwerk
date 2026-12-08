import { describe, expect, test } from 'vitest';
import type { Receipt } from '../storage/receipt.ts';
import type { Unit } from '../storage/unit.ts';
import { recordedTransportOf } from './recorded-transport-of.ts';

const unitWith = (receipt: Pick<Receipt, 'action' | 'request'> | undefined): Unit =>
  ({ receipts: { get: () => Promise.resolve(receipt) } }) as unknown as Unit;
const receiptOf = (action: string, transport: string) => ({
  action,
  request: { transport, remoteAddress: null, userAgent: null },
});

describe('the transport a re-decide runs under', () => {
  test('the transport of the accepting call, as the receipt keeps it', async () => {
    const unit = unitWith(receiptOf('library.book.reserve', 'y'));
    expect(await recordedTransportOf(unit, { commandId: 'c1' }, 'library.book.reserve')).toBe('y');
  });

  test("a receipt a worker's run wrote says 'job', which means the gate used null", async () => {
    const unit = unitWith(receiptOf('library.book.reserve', 'job'));
    expect(await recordedTransportOf(unit, { commandId: 'c1' }, 'library.book.reserve')).toBeNull();
  });

  test("a receipt a tenant hook or a control command wrote says 'runtime', which is null too", async () => {
    const unit = unitWith(receiptOf('library.book.reserve', 'runtime'));
    expect(await recordedTransportOf(unit, { commandId: 'c1' }, 'library.book.reserve')).toBeNull();
  });

  test('a receipt of another action, or none, is unknown', async () => {
    const other = unitWith(receiptOf('library.book.return', 'y'));
    expect(
      await recordedTransportOf(other, { commandId: 'c1' }, 'library.book.reserve'),
    ).toBeNull();
    expect(
      await recordedTransportOf(unitWith(undefined), { commandId: 'c1' }, 'library.book.reserve'),
    ).toBeNull();
  });

  test('a given transport wins over the receipt', async () => {
    const unit = unitWith(receiptOf('library.book.reserve', 'y'));
    const input = { commandId: 'c1', transport: 'x' };
    expect(await recordedTransportOf(unit, input, 'library.book.reserve')).toBe('x');
  });
});
