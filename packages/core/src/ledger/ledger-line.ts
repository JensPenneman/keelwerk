import type { LedgerRecord } from '../kernel/ledger-record.ts';

/** What one line of a ledger file is to a reader (S-34, WP-81). */
export type LedgerLine =
  | { readonly kind: 'record'; readonly record: LedgerRecord }
  /** An empty line, the link line or a type this release does not know. */
  | { readonly kind: 'skip' }
  /** A lone write mark. */
  | { readonly kind: 'mark' }
  /** A line cut off by a write that failed and ended by the next write's mark. */
  | { readonly kind: 'torn' }
  /** Not JSON, JSON that is not an object, or a known record type with a member missing or of another kind. */
  | { readonly kind: 'broken' };
