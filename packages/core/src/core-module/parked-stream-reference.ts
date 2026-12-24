/** The input of `core.unparkStream`: one parked stream of one consumer, as `core.consumerList` lists it. */
export interface ParkedStreamReference {
  readonly consumer: string;
  readonly namespace: string;
  readonly scopeId: string;
  readonly streamType: string;
  readonly streamId: string;
}
