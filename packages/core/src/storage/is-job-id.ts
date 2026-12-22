const digits = /^[1-9][0-9]{0,18}$/;

/** Whether `text` is a `kw_jobs.id` (bigint): a decimal whole number from 1 to 9223372036854775807, no sign, no leading zero. */
export function isJobId(text: string): boolean {
  return digits.test(text) && BigInt(text) <= 9_223_372_036_854_775_807n;
}
