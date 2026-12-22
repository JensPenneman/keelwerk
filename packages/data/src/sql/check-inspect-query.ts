import { isJobId } from '@keelwerk/core';
import { malformedQuery } from './malformed-query.ts';

/** `validation` (`core.malformed_request`) for a job read whose limit is no whole number from 1 to 10000 or whose id is no job id; every adapter asks the same question. */
export function checkInspectQuery(query: { readonly id?: string; readonly limit: number }): void {
  if (!Number.isInteger(query.limit) || query.limit < 1 || query.limit > 10_000) {
    throw malformedQuery('the limit of a job inspection is a whole number from 1 to 10000');
  }
  if (query.id !== undefined && !isJobId(query.id)) {
    throw malformedQuery('a job id is a whole number from 1 to 9223372036854775807');
  }
}
