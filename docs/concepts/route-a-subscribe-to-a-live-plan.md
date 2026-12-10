# Route a subscribe to a live plan

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller iterates `invoker.subscribe`; keelwerk sets the subscription up, runs its plan through the hub and hands out one frame at a time.

<!-- src: packages/core/src/invoker/route-subscribe.ts:11-107, packages/core/src/invoker/subscription-item-of.ts:9-30, packages/core/src/invoker/live-frame.ts:3-19 -->

Reached from: [Flows](../flows/README.md), [Create an invoker](create-an-invoker.md), [Answer a subscribe request](answer-a-subscribe-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller iterates subscribe"])
  S1{"Stream ended or signal aborted?"}
  S2[["Set up a subscribe"]]
  S3{"Setup refused the call?"}
  S4[["Keep a live connection"]]
  S5{"Hub failed?"}
  S6{"Hub ended the stream?"}
  S7{"Frame is a control frame?"}
  S8{"Item fits the event shape?"}
  S9["Translate the item once"]
  E1(["E1: ok"])
  E2(["E2: passed through"])
  E3(["E3: passed through"])
  E4(["E4: ok"])
  E5(["E5: core.internal 500"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 --> S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 -->|"yes"| E1
  S6 -->|"no"| S7
  S7 -->|"yes"| E4
  S7 -->|"no"| S8
  S8 -->|"no"| E5
  S8 -->|"yes"| S9
  S9 --> E4
  click S2 href "set-up-a-subscribe.md"
  click S4 href "keep-a-live-connection.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3 neutral
  class E1,E4 ok
  class E5 err
  class S2,S4 link
```

Links in the diagram: [Set up a subscribe](set-up-a-subscribe.md), [Keep a live connection](keep-a-live-connection.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The signal is aborted or the stream has ended, or the hub ends the stream. | `next()` answers `done`; no frame, no error. The deployment-wide slot is given back. | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "an aborted inv.signal returns the hub iterator" |
| E2 | `passed through` | A stage of the setup throws. | The error thrown from `next()`, shown as the session's API version shows it. | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "a gate refusal throws forbidden and the hub is never called" |
| E3 | `passed through` | The hub or a map fails after the setup. | The error thrown from `next()` as a `KeelwerkError` of the request's version. No second decision is reported. | [route-subscribe-regate.test.ts](../../packages/core/src/invoker/route-subscribe-regate.test.ts): "an open stream ends at its next revalidation once the switch is closed, with core.feature_suspended" |
| E4 | `ok` | The hub yields a control frame, or an item that fits its event shape. | One frame: `{ event, state? }`, or a control frame `head`, `reset` or `gap` unchanged. | [route-subscribe-items.test.ts](../../packages/core/src/invoker/route-subscribe-items.test.ts): "each item is translated once for the session version, control frames are not" |
| E5 | `core.internal` | An item of a custom subscription does not fit its declared event shape. | 500 from `next()`: "An item of "<action>" does not fit its event shape." The stream ends. | [route-subscribe-items.test.ts](../../packages/core/src/invoker/route-subscribe-items.test.ts): "a mapped item that does not fit the event shape ends the stream internal" |

<!-- src: packages/core/src/invoker/route-subscribe.ts:32-106, packages/core/src/invoker/subscription-item-of.ts:12-29, packages/core/src/invoker/route-subscribe.test.ts:255, packages/core/src/invoker/route-subscribe.test.ts:72, packages/core/src/invoker/route-subscribe-regate.test.ts:86, packages/core/src/invoker/route-subscribe-items.test.ts:93, packages/core/src/invoker/route-subscribe-items.test.ts:51 -->

## Steps

- **S1** Iteration is lazy: nothing starts until the first `next()`. An aborted `inv.signal`, or a stream that has ended, answers `done`.
- **S2** The setup runs once, on the first `next()`: session, gates, source plan and view, then one decision is reported.
- **S3** A setup failure carries the stage it was thrown at. A `KeelwerkError` is translated for the request's API version, so the caller sees that version's code.
- **S4** The hub of the app runs the plan. The deployment-wide slot that admission took is given back when the stream ends, however it ends.
- **S5** A failure after the setup belongs to the stream and is never a second decision. It is mapped to a `KeelwerkError` first.
- **S6** The hub's own end, or a client that leaves, answers `done`. A client that leaves while an iteration is running stops it quietly.
- **S7** A frame is an item `{ event, state? }` or a control frame: `head`, `reset` (reason `overflow`, `expired` or `resync`) or `gap`. Control frames pass unchanged.
- **S8** A custom subscription's item is checked against the event shape its action declares. The kernel builds the items of a generated `watch`.
- **S9** Each item is translated once, for the API version of the request that opened the stream; its `state` is kept.

<!-- src: packages/core/src/invoker/route-subscribe.ts:11-20, packages/core/src/invoker/route-subscribe.ts:33-106, packages/core/src/invoker/live-frame.ts:3-19, packages/core/src/invoker/subscription-item-of.ts:9-30, packages/core/src/invoker/set-up-subscription.ts:71-88 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/route-subscribe.ts:11-107 -->

## Where to go next

- [Set up a subscribe](set-up-a-subscribe.md): the stages before the hub runs.
- [Keep a live connection](keep-a-live-connection.md): the hub, the maps and how a connection ends.
- [Build the live view of a plan](build-the-live-view-of-a-plan.md): the plan key and the view of one subscriber.
- [Check a live filter](check-a-live-filter.md): what a filter may name.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
