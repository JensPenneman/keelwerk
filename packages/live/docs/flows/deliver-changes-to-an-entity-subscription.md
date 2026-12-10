# Deliver changes to an entity subscription

<!-- page: template=flow-page/1 head=a1eff492 -->

A live entity stream turns each batch of changes a reader hands over into items for its subscriber, or ends.

<!-- src: packages/live/src/hub/entity-subscriber.ts:143-154, packages/live/src/hub/entity-subscriber.ts:268-274, packages/live/src/hub/held-batches.ts:58-96 -->

Reached from: [Live flows](README.md), [@keelwerk/live](../../README.md), [Subscribe to an entity](subscribe-to-an-entity.md), [Close the live hub](close-the-live-hub.md).

## Diagram

```mermaid
flowchart TD
  START(["A reader hands a batch to a live stream"])
  S1{"Stream stopped from outside?"}
  S2{"Held batches at the limit?"}
  S3{"Batch touches a session dependency?"}
  S4["Hold the batch and revalidate"]
  S5{"Session renewed?"}
  S6{"Plan of the view unchanged?"}
  S7{"Batch newer than the start?"}
  S8{"Every change decided?"}
  S9{"Items fit the buffer?"}
  S10["Send the items"]
  E1(["E1: ended"])
  E2(["E2: peer left"])
  E3(["E3: closed with error"])
  E4(["E4: reset"])
  E5(["E5: reset"])
  E6(["E6: continues"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"hub or reader closed"| E1
  S1 -->|"consumer stopped"| E2
  S1 -->|"reader failed"| E3
  S1 -->|"no"| S2
  S2 -->|"yes"| E4
  S2 -->|"no"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S7
  S4 --> S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 -->|"no"| E5
  S8 -->|"yes"| S9
  S9 -->|"no"| E4
  S9 -->|"yes"| S10
  S10 --> E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4,E5,E6,E7 neutral
```

## Endings

| End | Result              | When                                                                                                 | The caller receives                                                                                                                      | Proved by                                                                                                                                                                                                                                                                                                  |
| --- | ------------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ended`             | The hub closes, or the reader of the scope closes and ends its listeners.                            | The queued frames are dropped and the stream is done; no frame, no error.                                                                | [hub-lifecycle.test.ts](../../test/hub/hub-lifecycle.test.ts): "stop ends every subscription without a frame or an error"                                                                                                                                                                                  |
| E2  | `peer left`         | The consumer stops reading and calls `return()`.                                                     | The stream is done and detaches from its reader.                                                                                         | `packages/live/src/hub/entity-subscriber.ts:347-351`                                                                                                                                                                                                                                                       |
| E3  | `closed with error` | Three reader passes in a row fail, the revalidation refuses the session, or the revalidation throws. | `next()` throws: for example `core.unauthenticated` for a revoked session, or `core.unavailable` "The live stream is not available now." | [scope-reader.test.ts](../../test/hub/scope-reader.test.ts): "three failed passes end every subscriber unavailable"; [revalidate-sessions.test.ts](../../test/hub/revalidate-sessions.test.ts): "a revoked principal ends the stream unauthenticated, and a reopen that throws fails closed"               |
| E4  | `reset`             | More batches are held than the limit allows, or the items do not fit the buffer.                     | The queue is replaced by one `reset` frame with reason `overflow` and the last state delivered; the stream ends.                         | [overflow.test.ts](../../test/hub/overflow.test.ts): "a consumer that never pulls gets reset overflow with its last delivered token and ends"; [overflow.test.ts](../../test/hub/overflow.test.ts): "bytes overflow before items: three 3 KiB rows"                                                        |
| E5  | `reset`             | The renewed view has another plan, or a removal cannot be decided.                                   | One `reset` frame with reason `resync` and no state; the stream ends.                                                                    | [saturation.test.ts](../../test/hub/saturation.test.ts): "a partial set that cannot judge a related change resets resync and ends the stream"; [saturation.test.ts](../../test/hub/saturation.test.ts): "the hub lists its subscriptions; fail ends one with the error, renew with another plan resets it" |
| E6  | `continues`         | The batch ends at or before the position the start covered.                                          | Nothing is sent; the stream stays live.                                                                                                  | `packages/live/src/hub/entity-subscriber.ts:144`                                                                                                                                                                                                                                                           |
| E7  | `continues`         | The batch is decided and its items fit the buffer.                                                   | One item for each change, in position order, each with its state token; the stream stays live.                                           | [live-hub.test.ts](../../test/hub/live-hub.test.ts): "items are in position order with increasing tokens"; [live-hub.test.ts](../../test/hub/live-hub.test.ts): "a row leaving the filter is removed left-view"                                                                                            |

<!-- src: packages/live/src/hub/entity-subscriber.ts:118-128, packages/live/src/hub/entity-subscriber.ts:143-154, packages/live/src/hub/entity-subscriber.ts:277-299, packages/live/src/hub/entity-subscriber.ts:301-308, packages/live/src/hub/entity-subscriber.ts:347-351, packages/live/src/hub/held-batches.ts:79-85, packages/live/src/hub/revalidate-sessions.ts:36-57, packages/live/src/hub/scope-reader.ts:17-18, packages/live/src/hub/scope-reader.ts:219-231, packages/live/src/hub/scope-reader.ts:291-310, packages/live/test/hub/hub-lifecycle.test.ts:103, packages/live/test/hub/scope-reader.test.ts:74, packages/live/test/hub/revalidate-sessions.test.ts:67, packages/live/test/hub/overflow.test.ts:58, packages/live/test/hub/overflow.test.ts:67, packages/live/test/hub/saturation.test.ts:55, packages/live/test/hub/saturation.test.ts:88, packages/live/test/hub/live-hub.test.ts:96, packages/live/test/hub/live-hub.test.ts:169 -->

## Steps

- **S1** Three things stop a stream from outside: the hub or the reader closing, the consumer leaving, and a reader that fails three passes in a row.
- **S2** The stream holds batches while a revalidation runs; a batch that arrives when 16 are held resets the stream.
- **S3** A batch that holds an event on a row the session depends on, such as the pass or session that authenticated it, is held before it is applied.
- **S4** The hub revalidates the session; a timer starts the same revalidation when the session expires or its interval passes, and ends or renews the stream the same way.
- **S5** A session that the revalidation refuses ends the stream with the error of the revalidation; nothing held is sent.
- **S6** A renewed session that gives another plan resets the stream, so the client starts again.
- **S7** A batch that ends at or before the covered position is ignored.
- **S8** Per row, the batch gives `created`, `changed`, `restored`, `archived` or `removed`; a change the visibility set cannot place and nobody judged resets the stream.
- **S9** Items go through a buffer bounded in items and bytes; a full buffer is replaced by a reset frame.
- **S10** The items are queued in position order, then the visibility set is updated.

<!-- src: packages/live/src/hub/entity-subscriber.ts:143-154, packages/live/src/hub/entity-subscriber.ts:287-297, packages/live/src/hub/held-batches.ts:50-96, packages/live/src/hub/revalidate-sessions.ts:41-57, packages/live/src/hub/revalidate-sessions.ts:100-135, packages/live/src/hub/changes-of-batch.ts:82-177 -->

## Settings and limits

- `maxHeldBatches`: hub option, integer of at least `1`, default `16`; batches held for a revalidation.
- `maxBufferedItems` and `maxBufferedBytes`: hub options, defaults `1000` and `1048576`; what one stream holds.
- `revalidateMs` and `revalidateTickMs`: hub options, defaults `60000` and `1000`; how often a session is checked and how often the timer looks.
- At most `3` failed reader passes in a row; a fixed value.

<!-- src: packages/live/src/hub/resolve-hub-limits.ts:37-48, packages/live/src/hub/scope-reader.ts:18 -->

## Where to go next

- [Subscribe to an entity](subscribe-to-an-entity.md): how the stream starts.
- [Serve a stream over server-sent events](serve-over-sse.md): a carrier writes the frames to a client.
- [Serve a stream over a WebSocket](serve-over-websocket.md): a carrier sends the frames as messages.
- [Live flows](README.md): every flow of this package.
- [@keelwerk/live](../../README.md): what the package adds and how to use it.
