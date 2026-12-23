/**
 * The first line of a ledger generation (section 15.1.8, S-88): the name of the file before it, in
 * the same directory: `<base>` for generation 1, `<base>.<n-1>` for generation n. A line of the file
 * sink's format only, not a `LedgerRecord`: `parseLedgerLine` skips it like every type it does not
 * know. A release from before generations reads only `<base>` and never opens a generation, so it
 * misses every record in them. Stored, final once written.
 */
export interface LedgerLinkRecord {
  readonly type: 'link';
  /** `<base>` or `<base>.<n>`: the base name of the ledger file, and a dot and a whole number from 1. */
  readonly previous: string;
}
