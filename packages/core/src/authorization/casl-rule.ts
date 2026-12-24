/**
 * A rule in CASL's raw-rule shape (section 8.7): what `core.me` hands a user interface so it can
 * hide what the principal cannot do. `serverOnly` marks a rule that cannot be evaluated without
 * data the client lacks: a client asks the server about the actions it names. The server enforces
 * every rule.
 */
export interface CaslRule {
  /** Action names; `manage` stands for every action, `read` for every query, a custom one included. */
  readonly action: readonly string[];
  /** The entity reference, the module id for module-level rules, or `all`. */
  readonly subject: string;
  /** Mongo-style conditions for a CASL matcher that reads `$and`, `$or` and `$nor`; absent: every row. */
  readonly conditions?: Readonly<Record<string, unknown>>;
  readonly fields?: readonly string[];
  readonly inverted?: boolean;
  readonly reason?: string;
  readonly serverOnly?: true;
}
