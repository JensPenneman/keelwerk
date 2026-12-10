# Subscribe to an entity

<!-- page: template=flow-page/1 head=a1eff492 -->

A subscriber reads the changes of one entity from the live hub; the stream sends the start rows or the replay, then a `head` frame.

<!-- src: packages/live/src/hub/create-live-hub.ts:80-96, packages/live/src/hub/entity-subscriber.ts:204-247, packages/live/src/hub/entity-subscriber.ts:310-331 -->

Reached from: [Live flows](README.md), [@keelwerk/live](../../README.md), [Close the live hub](close-the-live-hub.md).

## Diagram

```mermaid
flowchart TD
  START(["A subscriber reads hub.entity"])
  S1{"Hub closed?"}
  S2{"Stream stopped before first read?"}
  S3{"View built for the session?"}
  S4{"Stream ended while view built?"}
  S5{"Reader accepts the listener?"}
  S6{"Resume token given?"}
  S7{"Token judged resync?"}
  S8["Replay or page the start rows"]
  S9{"Start completes?"}
  S10[["Deliver changes to an entity subscription"]]
  E1(["E1: core.unavailable 503"])
  E2(["E2: ended"])
  E3(["E3: passed through"])
  E4(["E4: core.unavailable 503"])
  E5(["E5: reset"])
  E6(["E6: reset"])
  E7(["E7: closed with error"])
  E8(["E8: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"yes"| S7
  S6 -->|"no"| S8
  S7 -->|"resync"| E5
  S7 -->|"no"| S8
  S8 --> S9
  S9 -->|"reset resync"| E5
  S9 -->|"buffer full"| E6
  S9 -->|"error"| E7
  S9 -->|"yes"| S10
  S10 --> E8
  click S10 href "deliver-changes-to-an-entity-subscription.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3,E5,E6,E7,E8 neutral
  class E1,E4 err
  class S10 link
```

Links in the diagram: [Deliver changes to an entity subscription](deliver-changes-to-an-entity-subscription.md).

## Endings

| End | Result              | When                                                                                               | The caller receives                                                                                                                         | Proved by                                                                                                                                                                                                                                                                                                                                    |
| --- | ------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable`  | The hub is closed when the stream is made, or when it is first read.                               | 503: "The live hub has stopped." The first `next()` rejects.                                                                                | [hub-lifecycle.test.ts](../../test/hub/hub-lifecycle.test.ts): "a closed hub refuses new subscriptions with core.unavailable, and closes once"; [hub-close-during-start.test.ts](../../test/hub/hub-close-during-start.test.ts): "a stream first read after the close is refused core.unavailable, and every member of a closed hub says so" |
| E2  | `ended`             | The consumer stopped the stream before its first read, or the hub closed while the view was built. | The stream is done at once; no frame, no error, and nothing attaches to a reader.                                                           | [hub-close-during-start.test.ts](../../test/hub/hub-close-during-start.test.ts): "the stream ends without an error and nothing attaches to a reader"                                                                                                                                                                                         |
| E3  | `passed through`    | The kernel of the entity or its view refuses the session or the input.                             | The error of that part, unchanged; `next()` rejects with it.                                                                                | `packages/live/src/hub/entity-subscriber.ts:315-317, 327-329`                                                                                                                                                                                                                                                                                |
| E4  | `core.unavailable`  | The process, the scope or the plan group is at its subscriber limit, or the readers are closed.    | 503: "Live updates are not available now."                                                                                                  | [create-scope-readers.test.ts](../../test/hub/create-scope-readers.test.ts): "the process bound refuses with the same neutral message and logs which bound applied"; [scope-reader.test.ts](../../test/hub/scope-reader.test.ts): "a new distinct plan past the plan-group bound is refused with the neutral message, a known plan is not"   |
| E5  | `reset`             | The token is judged `resync`, or the replay cannot judge a change.                                 | One `reset` frame with reason `resync` and no state; the stream ends and no items are sent.                                                 | [resume.test.ts](../../test/hub/resume.test.ts): "a token of another principal or selector resynchronises and delivers nothing"; [resume.test.ts](../../test/hub/resume.test.ts): "a quantifier rule with a related change while disconnected sends reset resync"                                                                            |
| E6  | `reset`             | A start frame does not fit the buffer: a snapshot row, a replay item or the `head`.                | One `reset` frame with reason `overflow`, and the last state sent when one was sent; the stream ends.                                       | `packages/live/src/hub/entity-subscriber.ts:123-128, 241`                                                                                                                                                                                                                                                                                    |
| E7  | `closed with error` | The start throws after it began, for example a revoked session at a revalidation.                  | `next()` throws: the error itself, or `core.unavailable` "The live stream is not available now." for an error that is not a keelwerk error. | `packages/live/src/hub/entity-subscriber.ts:110-117, 244-246`                                                                                                                                                                                                                                                                                |
| E8  | `continues`         | The start rows or the replay are sent, the stream has caught up, and `head` is sent.               | The frames so far, then a `head` frame with the state token; the stream is live.                                                            | [live-hub.test.ts](../../test/hub/live-hub.test.ts): "from beginning emits the current rows, a head, then changed items with version and cause"                                                                                                                                                                                              |

<!-- src: packages/live/src/hub/create-live-hub.ts:21-33, packages/live/src/hub/create-live-hub.ts:65, packages/live/src/hub/create-live-hub.ts:86-87, packages/live/src/hub/entity-subscriber.ts:110-128, packages/live/src/hub/entity-subscriber.ts:213-217, packages/live/src/hub/entity-subscriber.ts:241-246, packages/live/src/hub/entity-subscriber.ts:310-351, packages/live/src/hub/create-scope-readers.ts:18, packages/live/src/hub/create-scope-readers.ts:99-108, packages/live/src/hub/scope-reader.ts:260-270, packages/live/src/hub/disclosure-replay.ts:76-84, packages/live/test/hub/hub-lifecycle.test.ts:153, packages/live/test/hub/hub-close-during-start.test.ts:46, packages/live/test/hub/hub-close-during-start.test.ts:63, packages/live/test/hub/create-scope-readers.test.ts:104, packages/live/test/hub/scope-reader.test.ts:238, packages/live/test/hub/resume.test.ts:161, packages/live/test/hub/resume.test.ts:176, packages/live/test/hub/live-hub.test.ts:36 -->

## Steps

- **S1** A hub that has closed answers a stream whose `next()` rejects at once; the hub lists the stream as a member at its first read and refuses when it has closed by then.
- **S2** Reading a stream that has already failed, or that the consumer stopped before reading, gives done without a start.
- **S3** The stream looks up the live kernel of the entity and builds the view of the session for the input; an error of either ends the read.
- **S4** After the view is built the stream may have ended, because the hub closed; then nothing attaches to a reader.
- **S5** The stream attaches to the reader of its scope and audience, then waits until the reader's first pass has joined it.
- **S6** The token is the one given for resuming, or the `after` token of the view; a view built with a token marks its visibility set as partial.
- **S7** The token must match the principal, the selector, the ids and the API version; the view judges it and answers a position or `resync`.
- **S8** A token replays what changed since its position under the current permissions. Without a token, a view that starts `from: 'beginning'` pages every row, 100 rows at a time, as `changed` or `archived`. Then the stream reads the batches that arrived meanwhile, revalidating the session first when one touched a row it depends on, and sends `head`.
- **S9** A start that completes sends `head` and goes live; the three other ways out end the stream.
- **S10** The held batches are applied; [Deliver changes to an entity subscription](deliver-changes-to-an-entity-subscription.md) continues from here.

<!-- src: packages/live/src/hub/create-live-hub.ts:63-72, packages/live/src/hub/create-live-hub.ts:86-96, packages/live/src/hub/entity-subscriber.ts:204-247, packages/live/src/hub/entity-subscriber.ts:310-331, packages/live/src/hub/entity-subscriber.ts:335-336, packages/live/src/hub/read-snapshot.ts:27-62, packages/live/src/hub/disclosure-replay.ts:51-121 -->

## Settings and limits

- `maxSubscribers`: hub option, integer of at least `1`, default `10000`; subscriptions of the process.
- `maxSubscribersPerScope`: hub option, integer of at least `1`, default `1000`; subscriptions of one scope.
- `maxPlanGroupsPerScope`: hub option, integer of at least `1`, default `200`; distinct plans of one scope.
- `maxBufferedItems` and `maxBufferedBytes`: hub options, defaults `1000` and `1048576`; what the stream holds before a consumer reads.
- `visibilityBound`: hub option, default `10000`; the rows a stream tracks as visible, and the streams one replay may judge.

<!-- src: packages/live/src/hub/resolve-hub-limits.ts:34-48, packages/live/src/hub/entity-subscriber.ts:78-82 -->

## Where to go next

- [Deliver changes to an entity subscription](deliver-changes-to-an-entity-subscription.md): the live stream after `head`.
- [Serve a stream over server-sent events](serve-over-sse.md): a carrier writes the frames to a client.
- [Live flows](README.md): every flow of this package.
- [@keelwerk/live](../../README.md): what the package adds and how to use it.
