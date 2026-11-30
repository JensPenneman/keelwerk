import { describe, expect, test } from 'vitest';
import type { Order } from './erasure-move-orders-generator.ts';
import type { Ending, runTwice } from './erasure-move-orders-twice.ts';

type Run = (order: Order) => Promise<Ending>;

/**
 * One case for each block of `size` orders (the last may be shorter), so that a block has a world of
 * its own: the in-memory adapter slows with all it holds. A last case asserts that the blocks hold
 * every order and that each ran exactly twice: a split must not drop an order silently.
 */
export function inBlocks(
  title: string,
  orders: readonly Order[],
  size: number,
  play: (block: readonly Order[], count: (run: Run) => Run) => ReturnType<typeof runTwice>,
): void {
  const blocks = Array.from({ length: Math.ceil(orders.length / size) }, (_, index) =>
    orders.slice(index * size, (index + 1) * size),
  );
  const ran = new Map<Order, number>();
  const count =
    (run: Run): Run =>
    (order) => {
      ran.set(order, (ran.get(order) ?? 0) + 1);
      return run(order);
    };
  describe(title, () => {
    test.each(blocks.map((block, index) => [index, block] as const))(
      'block %i',
      async (_index, block) => {
        const { failures, differing } = await play(block, count);
        expect(failures.slice(0, 3)).toEqual([]);
        expect(differing.slice(0, 3)).toEqual([]);
      },
    );
    test('every order ran, twice', () => {
      expect(blocks.flat()).toEqual(orders);
      expect(orders.filter((order) => ran.get(order) !== 2)).toEqual([]);
    });
  });
}
