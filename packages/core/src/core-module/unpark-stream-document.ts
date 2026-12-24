/** What `core.unparkStream` answers: the position the replay began at, a decimal string; null when the stream was not parked. */
export interface UnparkStreamDocument {
  readonly replayedFrom: string | null;
}
