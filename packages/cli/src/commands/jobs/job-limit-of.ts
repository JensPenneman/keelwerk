import { usageFailure } from '../../context/usage-failure.ts';

/** The `--limit` of a job listing: a whole number from 1 up; anything else is a usage failure (exit 2) before anything is sent. */
export function jobLimitOf(flags: Readonly<Record<string, unknown>>): number | undefined {
  const text = flags.limit;
  if (text === undefined) return undefined;
  if (typeof text !== 'string' || !/^[1-9][0-9]*$/.test(text)) {
    throw usageFailure('--limit is a whole number from 1.');
  }
  return Number(text);
}
