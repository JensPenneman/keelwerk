# Subscribe over server-sent events

<!-- page: template=flow-page/1 head=a1eff492 -->

A subscription opens one server-sent events connection with a `POST` request; the answer is either an event stream or the server's refusal.

<!-- src: packages/client/src/sse/open-sse-leg.ts:44-93 -->

Reached from: [Client flows](README.md), [@keelwerk/client](../../README.md), [Subscribe to a stream](subscribe-to-a-stream.md).

## Diagram

```mermaid
flowchart TD
  START(["A subscription opens a connection"])
  S1["Send the subscribe request"]
  S2{"Request could be sent?"}
  S3{"Answer is 200 with a body?"}
  S4{"Outage status without an error code?"}
  S5{"Status 404 with core.not_found?"}
  S6{"Answer is an error envelope?"}
  S7{"Content type is an event stream?"}
  S8[["Read server-sent events"]]
  E1(["E1: core.unavailable 503"])
  E2(["E2: core.unavailable 503"])
  E3(["E3: core.live_unavailable 503"])
  E4(["E4: an error code"])
  E5(["E5: core.internal 500"])
  E6(["E6: core.internal 500"])
  E7(["E7: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| S7
  S3 -->|"no"| S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 -->|"yes"| E4
  S6 -->|"no"| E5
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 --> E7
  click S8 href "read-server-sent-events.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E7 neutral
  class E1,E2,E3,E4,E5,E6 err
  class S8 link
```

Links in the diagram: [Read server-sent events](read-server-sent-events.md).

## Endings

| End | Result                  | When                                                                                | The caller receives                                                                                | Proved by                                                                                                                                                                        |
| --- | ----------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable`      | The request cannot be sent, for example the host is down.                           | 503: "The server could not be reached."; the original failure is its cause.                        | `packages/client/src/sse/open-sse-leg.ts:70-72`                                                                                                                                  |
| E2  | `core.unavailable`      | The status is 408, 502, 503 or 504 and the body holds no error code.                | 503: "The server answered" the status.                                                             | [remote-subscribe.test.ts](../../test/live/remote-subscribe.test.ts): "a 502 without an envelope after a frame resumes from the last token, as a proxy over a restarting server" |
| E3  | `core.live_unavailable` | The status is 404 and the error code is `core.not_found`.                           | 503: "Subscribing needs the live module, which this server does not run."                          | [remote-client-no-live.test.ts](../../test/live/remote-client-no-live.test.ts): "a 404 subscribe endpoint is core.live_unavailable, for subscribe and waitForEffects"            |
| E4  | an error code           | The answer is any other refusal with an error envelope.                             | The error's own code, kind and message, with the status of its kind.                               | [remote-subscribe-quota.test.ts](../../test/live/remote-subscribe-quota.test.ts): "is retried until the host lets the subscription in again: no loan is lost"                    |
| E5  | `core.internal`         | The status is not 200, or the body is missing, and the answer is no error envelope. | 500: "The server answered" the status "without an error envelope."                                 | `packages/client/src/sse/open-sse-leg.ts:81`, `packages/client/src/error-of-envelope.ts:16-26`                                                                                   |
| E6  | `core.internal`         | The status is 200 and the content type is not `text/event-stream`.                  | 500: "The server answered 200 with something that is not an event stream."; the body is cancelled. | [remote-subscribe.test.ts](../../test/live/remote-subscribe.test.ts): "a 200 that is not an event stream (a gate login page) is core.internal and ends the subscription"         |
| E7  | `continues`             | The answer is a 200 event stream.                                                   | No answer is sent; the events go to the subscription.                                              | [remote-subscribe.test.ts](../../test/live/remote-subscribe.test.ts): "yields head, then the loan that is created"                                                               |

<!-- src: packages/client/src/sse/open-sse-leg.ts:18-22, packages/client/src/sse/open-sse-leg.ts:70-92, packages/client/src/outage-statuses.ts:2, packages/client/src/live-unavailable.ts:5-10, packages/client/src/error-of-envelope.ts:16-47, packages/client/test/live/remote-subscribe.test.ts:228, packages/client/test/live/remote-client-no-live.test.ts:64, packages/client/test/live/remote-subscribe-quota.test.ts:30, packages/client/test/live/remote-subscribe.test.ts:183, packages/client/test/live/remote-subscribe.test.ts:72 -->

## Steps

- **S1** The request is `POST /_keelwerk/v1/subscribe` with the header `accept: text/event-stream` and a JSON body of `action`, and `input` and `after` when present.
- **S2** A caller's own abort is thrown as it is; any other failure of sending is `core.unavailable`.
- **S3** An answer that is not 200, or has no body, is read as a refusal in the next three checks.
- **S4** After this ending the subscription reopens from its last token; [Subscribe to a stream](subscribe-to-a-stream.md) holds the count.
- **S5** The client found the action in its surface, so a missing endpoint means the server has no live module.
- **S6** The surface is loaded to decode the declared details of the error.
- **S7** A 200 that is no event stream is final: it would end without a frame and be reopened for ever.
- **S8** The events of the body are read as the linked page describes.

<!-- src: packages/client/src/sse/open-sse-leg.ts:56-72, packages/client/src/sse/open-sse-leg.ts:73-81, packages/client/src/sse/open-sse-leg.ts:79-92, packages/client/src/subscribe-remote.ts:36-41 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/client/src/sse/open-sse-leg.ts:54-93 -->

## Where to go next

- [Read server-sent events](read-server-sent-events.md): the events of the open connection.
- [Subscribe to a stream](subscribe-to-a-stream.md): what a failed open leads to.
- [Client flows](README.md): every flow of this package.
- [@keelwerk/client](../../README.md): what the package adds and how to use it.
