# Deliver pokes

<!-- page: template=flow-page/1 head=a1eff492 -->

A live pokes stream turns each batch of changes into one poke that names the entity types that changed for the person, or ends.

<!-- src: packages/live/src/pokes/create-pokes-source.ts:129-162, packages/live/src/pokes/create-pokes-source.ts:208-224, packages/live/src/hub/held-batches.ts:58-96 -->

Reached from: [Live flows](README.md), [@keelwerk/live](../../README.md), [Subscribe to pokes](subscribe-to-pokes.md), [Close the live hub](close-the-live-hub.md).

## Diagram

```mermaid
flowchart TD
  START(["A reader hands a batch to a pokes stream"])
  S1{"Stream stopped from outside?"}
  S2{"Held batches at the limit?"}
  S3{"Batch touches a session dependency?"}
  S4["Hold the batch and revalidate"]
  S5{"Session renewed?"}
  S6{"Pokes view key unchanged?"}
  S7{"Batch newer than the join?"}
  S8{"Batch concerns an entity type?"}
  S9{"Poke fits the buffer?"}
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
  S8 -->|"no"| E6
  S8 -->|"yes"| S9
  S9 -->|"no"| E4
  S9 -->|"yes"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4,E5,E6,E7 neutral
```

## Endings

| End | Result              | When                                                                                    | The caller receives                                                                          | Proved by                                                                                                                                                                                                                                                 |
| --- | ------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ended`             | The hub closes, or the reader of the scope closes and ends its listeners.               | The queued frames are dropped and the stream is done; no frame, no error.                    | [pokes.test.ts](../../test/pokes/pokes.test.ts): "hub close ends the pokes stream without a frame"                                                                                                                                                        |
| E2  | `peer left`         | The consumer stops reading and calls `return()`.                                        | The stream is done and detaches from its reader.                                             | `packages/live/src/pokes/create-pokes-source.ts:266-270`                                                                                                                                                                                                  |
| E3  | `closed with error` | Three reader passes in a row fail, or the revalidation refuses the session.             | `next()` throws: for example `core.unauthenticated` for a revoked session.                   | [pokes.test.ts](../../test/pokes/pokes.test.ts): "a revoked session ends the pokes stream with unauthenticated"                                                                                                                                           |
| E4  | `reset`             | More batches are held than the limit allows, or the poke does not fit the buffer.       | One `reset` frame with reason `overflow` and the last state delivered; the stream ends.      | `packages/live/src/hub/held-batches.ts:81`; `packages/live/src/pokes/create-pokes-source.ts:86-96`                                                                                                                                                        |
| E5  | `reset`             | The renewed session gives a pokes view with another key.                                | One `reset` frame with reason `resync` and no state; the stream ends.                        | `packages/live/src/pokes/create-pokes-source.ts:216-218`                                                                                                                                                                                                  |
| E6  | `continues`         | The batch ends at or before the join, or no entity type of it concerns the person.      | Nothing is sent; the stream stays live.                                                      | [pokes.test.ts](../../test/pokes/pokes.test.ts): "a write in another tenant pokes nobody here"; [pokes-rows.test.ts](../../test/pokes/pokes-rows.test.ts): "a change to the row of another is not poked, and one to its own row is"                       |
| E7  | `continues`         | At least one entity type of the batch concerns the person and the poke fits the buffer. | One poke with `upto` and, per named entity type, the new state token; the stream stays live. | [pokes.test.ts](../../test/pokes/pokes.test.ts): "a write pokes its scope with the new state token of the entity type"; [pokes-rows.test.ts](../../test/pokes/pokes-rows.test.ts): "a row that leaves the plan of its owner is still poked to that owner" |

<!-- src: packages/live/src/pokes/create-pokes-source.ts:82-96, packages/live/src/pokes/create-pokes-source.ts:129-162, packages/live/src/pokes/create-pokes-source.ts:193-232, packages/live/src/pokes/create-pokes-source.ts:266-270, packages/live/src/hub/held-batches.ts:79-85, packages/live/src/hub/revalidate-sessions.ts:41-57, packages/live/src/hub/scope-reader.ts:219-231, packages/live/src/hub/scope-reader.ts:291-310, packages/live/test/pokes/pokes.test.ts:47, packages/live/test/pokes/pokes.test.ts:82, packages/live/test/pokes/pokes.test.ts:260, packages/live/test/pokes/pokes.test.ts:315, packages/live/test/pokes/pokes-rows.test.ts:61, packages/live/test/pokes/pokes-rows.test.ts:79 -->

## Steps

- **S1** The hub or the reader closing, the consumer leaving, and a reader that fails three passes in a row stop the stream from outside.
- **S2** The stream holds batches while a revalidation runs; a batch that arrives when 16 are held resets the stream.
- **S3** A batch that holds an event on a row the session depends on is held before it is applied.
- **S4** The hub revalidates the session; a timer does the same when the session expires or its interval passes.
- **S5** A session that the revalidation refuses ends the stream with the error of the revalidation.
- **S6** A renewed session whose pokes view has another key resets the stream, so the client starts again.
- **S7** A batch that ends at or before the position of the join is ignored.
- **S8** An entity type is named when the person's view holds it and either it has no row plan or one of its changed rows concerns the person; an entity declared without `watch` is never named.
- **S9** One poke carries `upto`, the state token at the end of the batch, and a state token for each named entity type.

<!-- src: packages/live/src/pokes/create-pokes-source.ts:129-162, packages/live/src/pokes/create-pokes-source.ts:208-224, packages/live/src/hub/held-batches.ts:50-96 -->

## Settings and limits

- `maxHeldBatches`: hub option, integer of at least `1`, default `16`; batches held for a revalidation.
- `maxBufferedItems` and `maxBufferedBytes`: hub options, defaults `1000` and `1048576`; what one stream holds.
- `revalidateMs` and `revalidateTickMs`: hub options, defaults `60000` and `1000`; how often a session is checked.

<!-- src: packages/live/src/hub/resolve-hub-limits.ts:37-48 -->

## Where to go next

- [Subscribe to pokes](subscribe-to-pokes.md): how the stream starts.
- [Serve a stream over server-sent events](serve-over-sse.md): a carrier writes the frames to a client.
- [Live flows](README.md): every flow of this package.
- [@keelwerk/live](../../README.md): what the package adds and how to use it.
