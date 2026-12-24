import type { NamespaceSource } from './namespace-source-of.ts';

/** One namespace doctor reads, with the label its findings name (`control`, or `<placement>/<app>`). */
export interface WorkSource {
  readonly label: string;
  readonly source: NamespaceSource;
}

/** Dead jobs of one queue in one namespace. */
export interface DeadLetterFact {
  readonly namespace: string;
  readonly queue: string;
  readonly dead: number;
}

/** Parked streams counted per namespace and consumer; `more` when a namespace held more than the bound. */
export interface ParkedStreamsFact {
  readonly counts: readonly {
    readonly namespace: string;
    readonly consumer: string;
    readonly streams: number;
  }[];
  readonly more: boolean;
}

/** A consumer's lease row; `expiredForMs` is negative while the lease is held. */
export interface ConsumerLeaseFact {
  readonly namespace: string;
  readonly consumer: string;
  readonly expiredForMs: number;
}

/** What doctor asks of the namespaces of every placement. */
export interface WorkReader {
  deadLetters(): Promise<readonly DeadLetterFact[]>;
  parkedStreams(): Promise<ParkedStreamsFact>;
  consumerLeases(): Promise<readonly ConsumerLeaseFact[]>;
}
