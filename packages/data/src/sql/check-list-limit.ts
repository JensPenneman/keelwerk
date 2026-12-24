import { malformedQuery } from './malformed-query.ts';

/** `validation` (`core.malformed_request`) for the limit of a listing that is no whole number from 1 to 10000; every adapter asks the same question. */
export function checkListLimit(limit: number): void {
  if (!Number.isInteger(limit) || limit < 1 || limit > 10_000) {
    throw malformedQuery('the limit of a listing is a whole number from 1 to 10000');
  }
}
