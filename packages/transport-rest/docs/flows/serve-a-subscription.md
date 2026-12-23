# Serve a subscription

<!-- page: template=flow-page/1 head=a1eff492 -->

A GET to a subscription route opens a server-sent event stream that the host carries, or answers a problem.

<!-- src: packages/transport-rest/src/subscriptions/serve-subscription.ts:22-108 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Serve an action route](serve-an-action-route.md).

## Diagram

```mermaid
flowchart TD
  START(["A request reaches a subscription route"])
  S1{"Request is HEAD?"}
  S2{"Host can serve a stream?"}
  S3{"Request asks for an event stream?"}
  S4{"Input is not a foreign schema?"}
  S5["Read the input and the resume token"]
  S6["Open the subscription and await its first frame"]
  S7{"Input and setup accepted?"}
  S8{"Host starts the response?"}
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.live_unavailable 503"])
  E3(["E3: core.malformed_request 400"])
  E4(["E4: core.unsupported 422"])
  E5(["E5: passed through"])
  E6(["E6: passed through"])
  E7(["E7: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| S4
  S2 -->|"no"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| E3
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> S6
  S6 --> S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 -->|"no"| E6
  S8 -->|"yes"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START,E5,E6 neutral
  class E7 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result                   | When                                                                                                                                                                                | The caller receives                                                       | Proved by                                                                                                                                                                                                                                                                                        |
| --- | ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.malformed_request` | The request method is `HEAD` and it does not ask for `text/event-stream`; a `HEAD` that asks for it is answered 405 by the host after its origin check and never reaches the route. | 400: "A subscription is opened with GET and Accept: text/event-stream."   | [subscription-routes.test.ts](../../test/subscription-routes.test.ts): "HEAD is a 400 core.malformed_request"                                                                                                                                                                                    |
| E2  | `core.live_unavailable`  | The host cannot serve a stream and the request asks for `text/event-stream`.                                                                                                        | 503 problem; the app has no live carrier.                                 | [subscription-routes.test.ts](../../test/subscription-routes.test.ts): "a deployment without the live module answers core.live_unavailable"                                                                                                                                                      |
| E3  | `core.malformed_request` | The host cannot serve a stream and the request does not ask for `text/event-stream`.                                                                                                | 400: "Send Accept: text/event-stream to open a subscription."             | [subscription-routes.test.ts](../../test/subscription-routes.test.ts): "a request without Accept: text/event-stream is a 400 core.malformed_request"                                                                                                                                             |
| E4  | `core.unsupported`       | The input of the subscription is a foreign schema, not a shape of members.                                                                                                          | 422: "This subscription cannot be opened over REST."                      | none                                                                                                                                                                                                                                                                                             |
| E5  | `passed through`         | The input does not decode, or the kernel refuses the setup: a malformed token, the rules, the input check.                                                                          | The problem document of that error; no stream starts and nothing is held. | [subscription-routes.test.ts](../../test/subscription-routes.test.ts): "a malformed Last-Event-ID or after is a 400 problem, not a stream"; [subscription-slots.test.ts](../../test/subscription-slots.test.ts): "holds nothing when the setup is refused: the host is never asked for a stream" |
| E6  | `passed through`         | The host cannot start the response.                                                                                                                                                 | The problem document of that error; the subscription is stopped.          | [subscription-slots.test.ts](../../test/subscription-slots.test.ts): "gives it back when the host cannot start the response"                                                                                                                                                                     |
| E7  | `ok`                     | The setup is accepted and the host starts the stream.                                                                                                                               | The event stream of the host, first frame ready.                          | [subscription-slots.test.ts](../../test/subscription-slots.test.ts): "takes the subscription for the stream and gives it back, and the request listener with it, when the host closes the stream"                                                                                                |

<!-- src: packages/transport-rest/src/subscriptions/serve-subscription.ts:29-40, packages/transport-rest/src/subscriptions/subscription-input-of.ts:19-24, packages/transport-rest/src/subscriptions/serve-subscription.ts:43-74, packages/transport-rest/src/subscriptions/serve-subscription.ts:99-108, packages/core/src/http/status-of-error.ts:36-48, packages/transport-rest/test/subscription-routes.test.ts:128, packages/transport-rest/test/subscription-routes.test.ts:177, packages/transport-rest/test/subscription-routes.test.ts:122, packages/transport-rest/test/subscription-routes.test.ts:100, packages/transport-rest/test/subscription-slots.test.ts:158, packages/transport-rest/test/subscription-slots.test.ts:168, packages/transport-rest/test/subscription-slots.test.ts:116, packages/transport-http/src/serve-request.ts:130-132, packages/transport-rest/test/subscription-routes.test.ts:191 -->

## Steps

- **S5** The input members are the query parameters, read like any `GET`. The resume token is the `Last-Event-ID` header when it is not empty; otherwise the query member `after`, unless the input declares `after` itself, as the generated `watch` does.
- **S6** The call carries the transport name `rest`. The token is passed on unchecked; the kernel refuses a malformed one when it sets the subscription up.
- **S8** The host reads the stream through an iterator. A host that closes the stream, a request that aborts or a source that fails after the first frame stops the subscription and gives back what it held.

<!-- src: packages/transport-rest/src/subscriptions/subscription-input-of.ts:25-36, packages/transport-rest/src/subscriptions/serve-subscription.ts:52-97, packages/transport-rest/test/subscription-slots.test.ts:128-156 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-rest/src/subscriptions/serve-subscription.ts:22-108 -->

## Where to go next

- [Serve an action route](serve-an-action-route.md): the flow that reaches this page.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
