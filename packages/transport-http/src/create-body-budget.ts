import type { Meter } from '@keelwerk/core';
import type { BodyBudget } from './body-budget.ts';

/** A budget of `total` bytes; every take and give is added to `held` (+bytes, -bytes). */
export function createBodyBudget(
  total: number,
  held: ReturnType<Meter['createUpDownCounter']>,
): BodyBudget {
  let used = 0;
  return {
    left: () => total - used,
    take(bytes) {
      if (used + bytes > total) return false;
      used += bytes;
      held.add(bytes);
      return true;
    },
    give(bytes) {
      if (bytes === 0) return;
      used -= bytes;
      held.add(-bytes);
    },
  };
}
