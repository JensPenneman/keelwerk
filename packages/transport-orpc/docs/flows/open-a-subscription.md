# Open a subscription

<!-- page: template=flow-page/1 head=a1eff492 -->

A procedure of a subscription decodes its input, subscribes as the request's session and sends the frames of the action as an event stream.

<!-- src: packages/transport-orpc/src/router/subscribe-procedure.ts:54-64, packages/transport-orpc/src/router/subscribe-procedure.ts:85-113 -->

Reached from: [oRPC transport flows](README.md), [@keelwerk/transport-orpc](../../README.md), [Answer an oRPC request](answer-an-orpc-request.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this transport adds.

## Diagram

```mermaid
flowchart TD
  START(["A procedure of a subscription runs"])
  S1{"Input holds only wire types?"}
  S2{"Input fits its schema?"}
  S3["Subscribe after Last-Event-ID"]
  S4[["Common steps of an action call"]]
  S5{"Common steps pass?"}
  S6{"Subscription gives a first frame?"}
  S7{"Next frame fails?"}
  S8{"Source has another frame?"}
  S9{"Frame is a reset?"}
  S10["Send the frame as an event"]
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.validation 422"])
  E3(["E3: shared"])
  E4(["E4: passed through"])
  E5(["E5: passed through"])
  E6(["E6: ok 200"])
  E7(["E7: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 --> S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 -->|"yes"| E5
  S7 -->|"no"| S8
  S8 -->|"no"| E6
  S8 -->|"yes"| S9
  S9 -->|"yes"| E7
  S9 -->|"no"| S10
  S10 --> S7
  click S4 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6,E7 ok
  class E1,E2 err
  class E3,E4,E5 neutral
  class S4 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                   | When                                                                                  | The caller receives                                                                | Proved by                                                                                                                                                                                                                                                               |
| --- | ------------------------ | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.malformed_request` | The input holds a value only oRPC revives.                                            | 400 as an HTTP error, no stream.                                                   | [wire.test.ts](../../test/wire.test.ts): "a value only oRPC revives is core.malformed_request with its path, on both serialisers"                                                                                                                                       |
| E2  | `core.validation`        | The input does not fit the schema of the action.                                      | 422 as an HTTP error, no stream.                                                   | none                                                                                                                                                                                                                                                                    |
| E3  | `shared`                 | Shared endings of every action call.                                                  | See [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md). | none                                                                                                                                                                                                                                                                    |
| E4  | `passed through`         | The subscription refuses before its first frame, such as a malformed `Last-Event-ID`. | The error with its own status as an HTTP error, no stream.                         | [subscriptions.test.ts](../../test/subscriptions.test.ts): "a malformed token answers 400 before any stream"; [response-facts.test.ts](../../test/response-facts.test.ts): "a subscription that is refused sets no deprecation"                                         |
| E5  | `passed through`         | A frame fails after the stream opened.                                                | The stream ends with the error of the frame.                                       | none                                                                                                                                                                                                                                                                    |
| E6  | `ok`                     | The source has no more frames, or the client cancels.                                 | 200 with an event stream that ends.                                                | [subscribe-procedure.test.ts](../../test/subscribe-procedure.test.ts): "cancelling the body returns the invoker’s iterator, after the invocation was aborted"                                                                                                           |
| E7  | `ok`                     | The frame is a reset.                                                                 | 200 with the reset as the last event; nothing after it goes out.                   | [reset-event-id.test.ts](../../test/reset-event-id.test.ts): "a reset ends the response: what the source yields after it never goes out"; [subscribe-procedure.test.ts](../../test/subscribe-procedure.test.ts): "a reset that is the first frame also ends the stream" |

<!-- src: packages/transport-orpc/src/wire/wire-of-native.ts:51-57, packages/transport-orpc/src/router/subscribe-procedure.ts:86-113, packages/transport-orpc/src/router/subscribe-procedure.ts:126-150, packages/transport-orpc/test/wire.test.ts:88, packages/transport-orpc/test/subscriptions.test.ts:89, packages/transport-orpc/test/response-facts.test.ts:185, packages/transport-orpc/test/subscribe-procedure.test.ts:52, packages/transport-orpc/test/reset-event-id.test.ts:72, packages/transport-orpc/test/subscribe-procedure.test.ts:238 -->

## Steps

- **S1** The input is put in its wire form, as for a query.
- **S2** The input is decoded against the action's schema.
- **S3** The invoker subscribes under the request's session; `Last-Event-ID` becomes the token to resume after.
- **S4** The common steps run as the linked page describes.
- **S5** A refusal of the common steps is thrown before the stream starts.
- **S6** The first frame is awaited before the answer starts, so a refusal answers as an HTTP error; the deprecation of the action is recorded only after it.
- **S7** A failure of a later frame ends the stream with an oRPC error.
- **S8** The source ends, or a cancel of the client aborts the invocation and returns the iterator of the invoker.
- **S9** A reset is rebuilt with its declared members; the invocation is aborted at once and the source is returned without waiting for it.
- **S10** An item is `{ data }`, or `{ data, id }` when it has a state token, which is also its event id; a head and a reset with a state carry the token as event id; a gap carries none.

<!-- src: packages/transport-orpc/src/router/subscribe-procedure.ts:15-52, packages/transport-orpc/src/router/subscribe-procedure.ts:85-113, packages/transport-orpc/src/router/subscribe-procedure.ts:117-150, packages/transport-orpc/test/subscribe-procedure.test.ts:82, packages/transport-orpc/test/subscribe-procedure.test.ts:158 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-orpc/src/router/subscribe-procedure.ts:65-164 -->

## Where to go next

- [Map an error to the wire](map-an-error-to-the-wire.md): the subscription raised an error.
- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md): the common steps of an action call.
- [oRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-orpc](../../README.md): what the package adds and how to use it.
