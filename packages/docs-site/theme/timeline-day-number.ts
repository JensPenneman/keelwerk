const dayLength = 86_400_000;

/** The number of days since 1970-01-01 of a whole date (`YYYY-MM-DD`), or `undefined` for anything else. */
export function dayNumber(value: string | undefined): number | undefined {
  if (value === undefined || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return undefined;
  }
  const time = Date.parse(`${value}T00:00:00Z`);
  return Number.isNaN(time) ? undefined : time / dayLength;
}
