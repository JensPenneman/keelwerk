/** A row of `kw_consumer_leases` (section 15.2.3): who holds a consumer's lease in the namespace, and until when. */
export interface ConsumerLeaseRow {
  readonly consumer: string;
  /** The owner id the holding consumers worker drew when it started. */
  readonly owner: string;
  /** In the past when no process holds the lease: a clean stop hands it over by setting it to the stop time. */
  readonly expiresAt: Temporal.Instant;
}
