# Close the live hub

<!-- page: template=flow-page/1 head=a1eff492 -->

The runtime closes the live hub with a deadline: every subscription ends without a frame, the readers stop, and the close never rejects.

<!-- src: packages/live/src/hub/create-live-hub.ts:109-123 -->

Reached from: [Live flows](README.md), [@keelwerk/live](../../README.md), [Subscribe to an entity](subscribe-to-an-entity.md), [Subscribe to pokes](subscribe-to-pokes.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime closes the live hub"])
  S1{"Hub already closing?"}
  S2["Stop the session revalidation"]
  S3["End every subscription"]
  S4["Close the readers"]
  S5{"Everything settled before deadline?"}
  E1(["E1: done"])
  E2(["E2: done"])
  E3(["E3: done"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 -->|"yes"| E2
  S5 -->|"no"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3 neutral
```

## Endings

| End | Result | When                                                                 | The caller receives                                     | Proved by                                                                                                                                      |
| --- | ------ | -------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `done` | The hub is already closing or closed.                                | The promise of the first close; nothing starts again.   | [hub-lifecycle.test.ts](../../test/hub/hub-lifecycle.test.ts): "a closed hub refuses new subscriptions with core.unavailable, and closes once" |
| E2  | `done` | Every member and every reader settles before the deadline.           | The promise resolves; the member list is empty.         | [hub-lifecycle.test.ts](../../test/hub/hub-lifecycle.test.ts): "stop ends every subscription without a frame or an error"                      |
| E3  | `done` | The deadline signal aborts while a pass or a start read still hangs. | The promise resolves at the deadline; it never rejects. | [create-scope-readers.test.ts](../../test/hub/create-scope-readers.test.ts): "close resolves at the deadline when a pass hangs"                |

<!-- src: packages/live/src/hub/create-live-hub.ts:109-123, packages/live/src/hub/create-scope-readers.ts:139-154, packages/live/test/hub/hub-lifecycle.test.ts:103, packages/live/test/hub/hub-lifecycle.test.ts:153, packages/live/test/hub/create-scope-readers.test.ts:170 -->

## Steps

- **S1** The first call starts the close; a repeated call returns the same promise.
- **S2** The timer that revalidates sessions stops and its records are cleared.
- **S3** Each subscription is told to close: its buffer closes, it detaches from its reader, and it waits for the start reads still running. The stream ends with no frame and no error.
- **S4** The readers close: each ends its listeners, the shared wake loops abort, and a reader refuses every attach after it.
- **S5** The close waits for the first of: everything settled, or the deadline signal. It then clears the member list. After the close, every member of the hub answers a stream whose `next()` rejects with `core.unavailable`.

<!-- src: packages/live/src/hub/create-live-hub.ts:21-33, packages/live/src/hub/create-live-hub.ts:109-123, packages/live/src/hub/revalidate-sessions.ts:122-128, packages/live/src/hub/entity-subscriber.ts:301-308, packages/live/src/hub/create-scope-readers.ts:139-154, packages/live/src/hub/scope-reader.ts:291-310 -->

## Settings and limits

No setting or fixed limit shapes this flow; the deadline is the signal the runtime passes in.

<!-- src: packages/live/src/hub/create-live-hub.ts:109-117 -->

## Where to go next

- [Subscribe to an entity](subscribe-to-an-entity.md): a stream first read after the close is refused.
- [Deliver changes to an entity subscription](deliver-changes-to-an-entity-subscription.md): a live stream ends when the hub closes.
- [Subscribe to pokes](subscribe-to-pokes.md): the same for pokes.
- [Live flows](README.md): every flow of this package.
- [@keelwerk/live](../../README.md): what the package adds and how to use it.
