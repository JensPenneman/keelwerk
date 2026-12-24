/** A consumer's lease row in one namespace, as `core.consumerList` answers it. */
interface ConsumerLeaseDocument {
  readonly namespace: string;
  readonly consumer: string;
  readonly leaseOwner: string;
  /** An ISO instant; in the past when no process holds the lease. */
  readonly leaseExpiresAt: string;
}

/** A parked stream in one namespace, as `core.consumerList` answers it. */
interface ParkedStreamDocument {
  readonly namespace: string;
  readonly consumer: string;
  readonly scopeId: string;
  readonly streamType: string;
  readonly streamId: string;
  /** The position the replay starts at, a decimal string. */
  readonly from: string;
  readonly attempts: number;
  /** The code of the last error: the store keeps its kind and code only. */
  readonly error: string;
  /** An ISO instant. */
  readonly parkedAt: string;
}

/** What `core.consumerList` answers: the lease rows and the parked streams of every namespace this process reaches, at most 1000 of each. */
export interface ConsumerListDocument {
  readonly items: readonly ConsumerLeaseDocument[];
  readonly parked: readonly ParkedStreamDocument[];
  /** True when a list stopped at 1000. */
  readonly truncated: boolean;
}
