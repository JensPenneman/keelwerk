# End a stream the host serves

<!-- page: template=flow-page/1 head=a1eff492 -->

The host wraps the body of a stream a route answers with, and ends it at the first of the body's own end, the client leaving, a time limit, a stop or the end of the session.

<!-- src: packages/transport-http/src/with-stream-slot.ts:10-31, packages/transport-http/src/with-stream-slot.ts:110-183 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Hold a stream slot for a route](hold-a-stream-slot-for-a-route.md).

## Diagram

```mermaid
flowchart TD
  START(["The host holds a wrapped stream body"])
  S1{"Which comes first?"}
  S2{"Stream is an event stream?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: passed through"])
  E4(["E4: ended"])
  E5(["E5: ended"])
  E6(["E6: core.unauthenticated"])
  E7(["E7: passed through"])
  E8(["E8: passed through"])
  START --> S1
  S1 -->|"body ends"| E1
  S1 -->|"client cancels"| E2
  S1 -->|"body errors"| E3
  S1 -->|"time limit"| E4
  S1 -->|"host stops"| E5
  S1 -->|"chunk after expiry"| E6
  S1 -->|"session check fails"| S2
  S2 -->|"yes"| E7
  S2 -->|"no"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
  class E6 err
  class E3,E4,E5,E7,E8 neutral
```

## Endings

| End | Result                 | When                                                                                           | The caller receives                                                                          | Proved by                                                                                                                                                                                             |
| --- | ---------------------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`                   | The route's body ends by itself.                                                               | Every chunk, then the end of the body; the slot is free and nothing is logged.               | [mounted-stream-drain.test.ts](../../test/mounted-stream-drain.test.ts): "drains until its end, every chunk reaches the client, the slot is free and nothing is logged; an event stream ends at once" |
| E2  | `ok`                   | The client cancels the body.                                                                   | The route's body is cancelled and the slot is free.                                          | [mounted-stream.test.ts](../../test/mounted-stream.test.ts): "a mounted event-stream response holds a stream slot until its body ends or is cancelled"                                                |
| E3  | `passed through`       | Reading the route's body fails.                                                                | The body errors with the route's failure; the slot is free.                                  | none                                                                                                                                                                                                  |
| E4  | `ended`                | `live.maxDurationMs` has passed since the answer arrived.                                      | The body closes after the chunks already queued; the slot is free.                           | [mounted-stream-life.test.ts](../../test/mounted-stream-life.test.ts): "at the maximum duration the body ends cleanly, the route's signal aborts, its body is cancelled and the slot is free"         |
| E5  | `ended`                | The host stops, or had begun to stop when the route answered, and the body is an event stream. | The body closes cleanly after the chunks already queued.                                     | [mounted-stream-life.test.ts](../../test/mounted-stream-life.test.ts): "at the host's stop every counted stream ends cleanly"                                                                         |
| E6  | `core.unauthenticated` | A chunk arrives at or after the session's expiry.                                              | The chunk is dropped and the body closes.                                                    | [mounted-stream-expiry.test.ts](../../test/mounted-stream-expiry.test.ts): "a chunk that reaches the host after the expiry is dropped before the timer of the expiry has run"                         |
| E7  | `passed through`       | The session check fails and the body is an event stream.                                       | The body closes at once; the error's code is the reason.                                     | [mounted-stream-life.test.ts](../../test/mounted-stream-life.test.ts): "a session that no longer resolves at the re-check ends the stream within one revalidation interval"                           |
| E8  | `passed through`       | The session check fails and the body is not an event stream.                                   | The body goes on for one revalidation interval, then closes; the error's code is the reason. | [mounted-stream-other-types.test.ts](../../test/mounted-stream-other-types.test.ts): "that never ends is cut one revalidation interval after a failed check"                                          |

<!-- src: packages/transport-http/src/with-stream-slot.ts:74-85, packages/transport-http/src/with-stream-slot.ts:116-148, packages/transport-http/src/with-stream-slot.ts:161-182, packages/transport-http/test/mounted-stream-drain.test.ts:103, packages/transport-http/test/mounted-stream.test.ts:44, packages/transport-http/test/mounted-stream-life.test.ts:23, packages/transport-http/test/mounted-stream-life.test.ts:40, packages/transport-http/test/mounted-stream-life.test.ts:54, packages/transport-http/test/mounted-stream-expiry.test.ts:252, packages/transport-http/test/mounted-stream-other-types.test.ts:66 -->

## Steps

- **S1** The host ends a stream once: the body closes after what was queued, the route's signal aborts, the route's body is cancelled without waiting, the slot is free, and one `info` line "stream ended by the host" records the reason. A stream the host served itself ends with its own frame instead.
- **S2** An event stream has a `content-type` of media type `text/event-stream`. It ends at once when its session check fails. Any other body is finishing ordinary work; it may go on for one `liveSocket.revalidateMs` and is cut after that. At a stop it drains until the deadline.

<!-- src: packages/transport-http/src/with-stream-slot.ts:74-85, packages/transport-http/src/with-stream-slot.ts:156-157, packages/transport-http/src/is-event-stream-response.ts:1-4, packages/transport-http/src/with-stream-slot.ts:168-176, packages/transport-http/src/with-stream-slot.ts:52-57, packages/transport-http/test/mounted-stream-other-types.test.ts:36 -->

## Settings and limits

- `live.maxDurationMs`: option of `httpHost`, default `86400000`; the longest life of a stream.
- `liveSocket.revalidateMs`: option of `httpHost`, default `60000`; how often the host checks the session of a stream, and how long a body that is no event stream may go on after its session ends.

<!-- src: packages/transport-http/src/create-http-host.ts:62, packages/transport-http/src/create-http-host.ts:86, packages/transport-http/src/with-stream-slot.ts:164-182 -->

## Where to go next

- [Hold a stream slot for a route](hold-a-stream-slot-for-a-route.md): how the stream reaches this flow.
- [Stop the host](stop-the-host.md): a stop ends the event streams.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
