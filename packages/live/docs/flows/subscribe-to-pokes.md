# Subscribe to pokes

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in subscriber follows pokes: short frames that name the entity types the person reads when they change.

<!-- src: packages/live/src/hub/create-live-hub.ts:97-98, packages/live/src/pokes/create-pokes-source.ts:164-191, packages/live/src/pokes/create-pokes-source.ts:234-250 -->

Reached from: [Live flows](README.md), [@keelwerk/live](../../README.md), [Close the live hub](close-the-live-hub.md).

## Diagram

```mermaid
flowchart TD
  START(["A subscriber reads hub.pokes"])
  S1{"Hub closed?"}
  S2{"Pokes source given?"}
  S3{"Stream stopped before first read?"}
  S4{"Pokes view built?"}
  S5{"Stream ended while view built?"}
  S6{"Reader accepts the listener?"}
  S7{"Resume token given?"}
  S8{"Token accepted?"}
  S9["Poke once if the token is behind"]
  S10{"Poke fits the buffer?"}
  E1(["E1: core.unavailable 503"])
  E2(["E2: core.live_unavailable 503"])
  E3(["E3: ended"])
  E4(["E4: passed through"])
  E5(["E5: reset"])
  E6(["E6: closed with error"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 -->|"no"| E1
  S6 -->|"yes"| S7
  S7 -->|"no"| E7
  S7 -->|"yes"| S8
  S8 -->|"resync"| E5
  S8 -->|"error"| E6
  S8 -->|"yes"| S9
  S9 --> S10
  S10 -->|"no"| E5
  S10 -->|"yes"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E4,E5,E6,E7 neutral
  class E1,E2 err
```

## Endings

| End | Result                  | When                                                                                                    | The caller receives                                                                                            | Proved by                                                                                                                                                                                                                                                      |
| --- | ----------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable`      | The hub is closed when the stream is made or first read, or the readers refuse the listener at a limit. | 503: "The live hub has stopped." or "Live updates are not available now." The first `next()` rejects.          | [hub-lifecycle.test.ts](../../test/hub/hub-lifecycle.test.ts): "a closed hub refuses new subscriptions with core.unavailable, and closes once"                                                                                                                 |
| E2  | `core.live_unavailable` | The hub was opened without a pokes source.                                                              | 503: "This live source is not available in this release."                                                      | [live-module.test.ts](../../test/hub/live-module.test.ts): "without live subscribe is core.live_unavailable"                                                                                                                                                   |
| E3  | `ended`                 | The consumer stopped the stream before its first read, or the hub closed while the view was built.      | The stream is done; no frame, no error.                                                                        | `packages/live/src/pokes/create-pokes-source.ts:239, 254-255`                                                                                                                                                                                                  |
| E4  | `passed through`        | The kernel or the pokes view refuses the session.                                                       | The error of that part, unchanged; `next()` rejects with it.                                                   | `packages/live/src/pokes/create-pokes-source.ts:237-238, 246-249`                                                                                                                                                                                              |
| E5  | `reset`                 | The token is judged `resync`, or the poke at the join does not fit the buffer.                          | One `reset` frame, reason `resync` without a state, or reason `overflow` with the last state; the stream ends. | [pokes.test.ts](../../test/pokes/pokes.test.ts): "a token of a reader with another plan ends the stream at the join with reset resync"                                                                                                                         |
| E6  | `closed with error`     | The token is of another scope, or is malformed, or the judgement fails.                                 | `next()` throws: the error of the judgement, or `core.unavailable` "The live stream is not available now."     | [pokes.test.ts](../../test/pokes/pokes.test.ts): "a token of another scope is refused and a malformed one is a validation error"                                                                                                                               |
| E7  | `continues`             | No token is given, or the token is accepted and any poke at the join fits.                              | No frame yet, or one poke at the head that names every entity type of the view; the stream is live.            | [pokes.test.ts](../../test/pokes/pokes.test.ts): "resume from upto: nothing new is silent at the join, a later write pokes"; [pokes.test.ts](../../test/pokes/pokes.test.ts): "resume from behind the head: a write before the follow names every entity type" |

<!-- src: packages/live/src/hub/create-live-hub.ts:21-33, packages/live/src/hub/create-live-hub.ts:63-72, packages/live/src/hub/create-live-hub.ts:97-98, packages/live/src/pokes/create-pokes-source.ts:86-96, packages/live/src/pokes/create-pokes-source.ts:164-191, packages/live/src/pokes/create-pokes-source.ts:234-270, packages/live/src/hub/create-scope-readers.ts:99-108, packages/live/test/hub/hub-lifecycle.test.ts:153, packages/live/test/hub/live-module.test.ts:69, packages/live/test/pokes/pokes.test.ts:110, packages/live/test/pokes/pokes.test.ts:129, packages/live/test/pokes/pokes.test.ts:146, packages/live/test/pokes/pokes.test.ts:167 -->

## Steps

- **S1** A closed hub answers a stream whose `next()` rejects; the stream lists itself with the hub at its first read and refuses if the hub has closed by then.
- **S2** A hub that was opened without a pokes source answers `core.live_unavailable`.
- **S3** Reading a stream that failed, or that the consumer stopped before reading, gives done.
- **S4** The stream looks up the kernel of the command receipts and builds the pokes view of the session: the entity types the person may read.
- **S5** If the hub closes while the view is built, nothing attaches to a reader.
- **S6** The stream attaches to the reader of its scope and waits for the reader's first pass to join it.
- **S7** The stream resumes from the token given; without one it goes live with no poke.
- **S8** The view judges the token: `resync` ends the stream, and a token of another scope or a malformed one is an error.
- **S9** A token behind the head gets one poke at the head that names every entity type of the view, when the view has any.
- **S10** The poke goes through the bounded buffer; a full buffer is replaced by a reset frame.

<!-- src: packages/live/src/pokes/create-pokes-source.ts:164-191, packages/live/src/pokes/create-pokes-source.ts:234-255, packages/live/src/hub/create-live-hub.ts:63-72, packages/live/src/hub/create-live-hub.ts:97-98 -->

## Settings and limits

- `maxSubscribers`, `maxSubscribersPerScope` and `maxPlanGroupsPerScope`: hub options, integers of at least `1`, defaults `10000`, `1000` and `200`; the limits that make a reader refuse.
- `maxBufferedItems` and `maxBufferedBytes`: hub options, defaults `1000` and `1048576`; what one stream holds.

<!-- src: packages/live/src/hub/resolve-hub-limits.ts:37-43 -->

## Where to go next

- [Deliver pokes](deliver-pokes.md): the live stream after the join.
- [Serve a stream over server-sent events](serve-over-sse.md): a carrier writes the frames to a client.
- [Live flows](README.md): every flow of this package.
- [@keelwerk/live](../../README.md): what the package adds and how to use it.
