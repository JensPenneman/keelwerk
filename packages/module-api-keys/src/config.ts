import { field, shape } from '@keelwerk/core';

/** The key lifetime (G1 of WP-288). */
export const config = shape({
  /**
   * The longest a key may live, in days from its creation: `api-keys.create` refuses a later
   * `expiresAt` and gives a key created without one this lifetime, so no key lives for ever.
   */
  maxLifetimeDays: field.integer({ min: 1, max: 3660 }).default(366),
});
