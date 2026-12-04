/** The bytes of request bodies being read at once on the TCP listener, out of one total (16.4.11). */
export interface BodyBudget {
  /** The bytes that are left to take. */
  left(): number;
  /** Takes `bytes` (> 0) more; false, taking nothing, when they do not fit in what is left. */
  take(bytes: number): boolean;
  /** Gives back `bytes` taken earlier; 0 is a no-op. */
  give(bytes: number): void;
}
