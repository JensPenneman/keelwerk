# Subscribe to a stream

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller iterates a subscription of the app; each item arrives decoded, and a dropped connection resumes from its last token.

<!-- src: packages/client/src/subscribe-remote.ts:14-97, packages/client/src/resume-frames.ts:23-34 -->

Reached from: [Client flows](README.md), [@keelwerk/client](../../README.md), [Wait for the effects of a command](wait-for-the-effects-of-a-command.md), [Wait for effects by id](wait-for-effects-by-id.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller starts iterating client.subscribe"])
  S1{"Action is a subscription in the surface?"}
  S2{"Input fits the action's fields?"}
  S3{"Subscribe endpoint answers 404?"}
  S4["Read the next frame or event"]
  S5{"Dropped before any frame with no retry left?"}
  S6{"Event is an error?"}
  S7{"Event says version retired?"}
  S8{"Stream complete or caller stopped?"}
  S9{"Item fits the action's output?"}
  S10["Yield the item to the caller"]
  E1(["E1: core.not_found 404"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.live_unavailable 503"])
  E4(["E4: core.unavailable 503"])
  E5(["E5: an error code"])
  E6(["E6: core.api_version_retired 410"])
  E7(["E7: ended"])
  E8(["E8: core.internal 500"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 --> S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 -->|"yes"| E5
  S6 -->|"no"| S7
  S7 -->|"yes"| E6
  S7 -->|"no"| S8
  S8 -->|"yes"| E7
  S8 -->|"no"| S9
  S9 -->|"no"| E8
  S9 -->|"yes"| S10
  S10 --> S4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START neutral
  class E7 ok
  class E1,E2,E3,E4,E5,E6,E8 err
```

## Endings

| End | Result                     | When                                                                                                                                                               | The caller receives                                                                              | Proved by                                                                                                                                                                                                                                                                            |
| --- | -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.not_found`           | The action is missing from the surface or is not a subscription.                                                                                                   | 404: "The surface has no subscription" followed by the ref.                                      | [remote-client-no-live.test.ts](../../test/live/remote-client-no-live.test.ts): "subscribing to an action the surface does not have as a subscription is core.not_found"                                                                                                             |
| E2  | `core.validation`          | The input does not fit the fields of the action.                                                                                                                   | 422 with the issues of the encoding.                                                             | `packages/client/src/subscribe-remote.ts:25`, `packages/client/src/encode-with-surface.ts:63`                                                                                                                                                                                        |
| E3  | `core.live_unavailable`    | The subscribe endpoint answers 404 with `core.not_found`; on the WebSocket carrier, the socket closes before it is ready more than `retry.retries` times in a row. | 503 as a `ClientError`; the iteration ends with it.                                              | [remote-client-no-live.test.ts](../../test/live/remote-client-no-live.test.ts): "a 404 subscribe endpoint is core.live_unavailable, for subscribe and waitForEffects"                                                                                                                |
| E4  | `core.unavailable`         | The connection fails or closes before any frame, and no retry is left.                                                                                             | 503 as a `ClientError`; the iteration ends with it.                                              | [resume-frames.test.ts](../../test/live/resume-frames.test.ts): "gives up with the last failure after the retries when no frame ever came"; [resume-frames.test.ts](../../test/live/resume-frames.test.ts): "ends with core.unavailable when every connection closes before a frame" |
| E5  | an error code              | The stream sends an error event, or an open is refused with an error envelope that is not retried.                                                                 | The error's own code, kind and message, with the status of its kind; the iteration ends with it. | [resume-frames.test.ts](../../test/live/resume-frames.test.ts): "throws an error event and version_retired through the failure mapping"                                                                                                                                              |
| E6  | `core.api_version_retired` | The stream ends with its API version retired.                                                                                                                      | 410 as a `ClientError`; the iteration ends with it.                                              | [resume-frames.test.ts](../../test/live/resume-frames.test.ts): "throws an error event and version_retired through the failure mapping"                                                                                                                                              |
| E7  | `ended`                    | The stream ends complete, or the caller stops the iteration.                                                                                                       | The iteration ends with no error.                                                                | [resume-frames.test.ts](../../test/live/resume-frames.test.ts): "yields the frames and ends at end complete"; [resume-frames.test.ts](../../test/live/resume-frames.test.ts): "ends quietly when the signal aborts"                                                                  |
| E8  | `core.internal`            | An item does not fit the output of the action.                                                                                                                     | 500 as a `ClientError`; the connection is closed before the error is thrown.                     | [invoke-wait-unsettled.test.ts](../../test/live/invoke-wait-unsettled.test.ts): "closes the connection before it throws, and ends"                                                                                                                                                   |

<!-- src: packages/client/src/subscribe-remote.ts:19-43, packages/client/src/subscribe-remote.ts:62-96, packages/client/src/resume-frames.ts:98-204, packages/client/src/sse/open-sse-leg.ts:73-92, packages/client/src/websocket/open-socket-leg.ts:229-237 -->

## Steps

- **S1** The surface loads first (see Load the surface); the ref must be a subscription of it.
- **S2** The input is encoded with the surface.
- **S3** The carrier is server-sent events by default, or the WebSocket carrier when `live` is `websocket`. A server-sent events answer of 200 that is no event stream is `core.internal` and is not reopened.
- **S4** The next frame or event is read; a reset with reason `overflow` and a state reopens from that state and is not yielded, and any other reset is yielded and the subscription reopens without its token.
- **S5** A dropped connection reopens after a backoff from its last token. Before the first frame, failed opens are counted; after a frame the subscription never gives up on a drop.
- **S6** An error event ends the iteration with the error's own code.
- **S7** An end with the reason `version_retired` ends the iteration with `core.api_version_retired`.
- **S8** An end with the reason `complete` ends the iteration; so does an abort of the caller.
- **S9** An item is decoded with the output of the action; control frames are yielded without decoding.
- **S10** The item goes to the caller. Ending the iteration closes the open connection at once.

<!-- src: packages/client/src/subscribe-remote.ts:25-26, packages/client/src/subscribe-remote.ts:69, packages/client/src/resume-frames.ts:145-187, packages/client/src/resume-frames.ts:198-200 -->

## Settings and limits

- `retry.retries`: setting, integer, default `3`; failed opens allowed before the first frame.
- `live`: setting, `'sse'` or `'websocket'`, default `'sse'`; the carrier of subscriptions.

<!-- src: packages/client/src/create-retry-policy.ts:24, packages/client/src/subscribe-remote.ts:26, packages/client/src/remote-client-options.ts:18-25 -->

## Where to go next

- [Load the surface](load-the-surface.md): the surface a subscription starts from.
- [Subscribe over server-sent events](subscribe-over-server-sent-events.md): the default carrier of a subscription.
- [Subscribe over a WebSocket](subscribe-over-a-websocket.md): the carrier when `live` is `websocket`.
- [Answer a subscribe request](../../../../docs/concepts/answer-a-subscribe-request.md): what the server does with the open.
- [Client flows](README.md): every flow of this package.
- [@keelwerk/client](../../README.md): what the package adds and how to use it.
