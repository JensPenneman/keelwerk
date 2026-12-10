# Choose the protocol endpoint

<!-- page: template=flow-page/1 head=a1eff492 -->

A path under the protocol base names one endpoint of the invocation protocol; an unknown path or a wrong method is refused.

<!-- src: packages/transport-http/src/serve-request.ts:45-82 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Route the request](route-the-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A path under the protocol base"])
  S1{"Path names a protocol route?"}
  S2{"Path is the live endpoint?"}
  S3{"Method suits the route?"}
  S4{"Route is invoke?"}
  S5[["Read the invoke request"]]
  S6{"Route is batch?"}
  S7[["Answer a batch request"]]
  S8{"Route is subscribe?"}
  S9[["Answer a subscribe request"]]
  S10[["Answer a surface or capabilities request"]]
  E1(["E1: core.not_found 404"])
  E2(["E2: core.unsupported 422"])
  E3(["E3: core.unsupported 405"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> E4
  S6 -->|"yes"| S7
  S6 -->|"no"| S8
  S7 --> E4
  S8 -->|"yes"| S9
  S8 -->|"no"| S10
  S9 --> E4
  S10 --> E4
  click S5 href "read-the-invoke-request.md"
  click S7 href "answer-a-batch-request.md"
  click S9 href "answer-a-subscribe-request.md"
  click S10 href "answer-a-surface-or-capabilities-request.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E1,E2,E3 err
  class S5,S7,S9,S10 link
```

Links in the diagram: [Read the invoke request](read-the-invoke-request.md), [Answer a batch request](answer-a-batch-request.md), [Answer a subscribe request](answer-a-subscribe-request.md), [Answer a surface or capabilities request](answer-a-surface-or-capabilities-request.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.not_found` | A path under `/_keelwerk/v1` is none of `/invoke`, `/batch`, `/live`, `/subscribe`, `/surface` and `/capabilities`. | 404 with the message "There is no such endpoint." | [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "answers 405 for a wrong method and 404 for an unknown endpoint" |
| E2 | `core.unsupported` | A plain request reaches `/_keelwerk/v1/live`. | 422 with the message "Open this endpoint as a WebSocket." | [live-socket-origin.test.ts](../../packages/transport-http/test/live-socket-origin.test.ts): "an upgrade offering no keelwerk.live.v1 is refused; a plain GET of /_keelwerk/v1/live is core.unsupported" |
| E3 | `core.unsupported` | A protocol route receives a method it does not take. | 405 with an `Allow` header naming the methods the route takes; message `Use <allow> on this endpoint.` | [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "answers 405 for a wrong method and 404 for an unknown endpoint" |
| E4 | `continues` | The route takes the method. | No answer is sent here; the endpoint's page gives it. | none |

<!-- src: packages/transport-http/src/serve-request.ts:70-73, packages/transport-http/src/serve-request.ts:58-62, packages/transport-http/test/live-socket-origin.test.ts:93, packages/transport-http/src/serve-request.ts:34-43, packages/transport-http/src/serve-request.ts:52, packages/transport-http/src/serve-request.ts:55, packages/transport-http/src/serve-request.ts:67, packages/transport-http/src/serve-request.ts:70, packages/transport-http/src/serve-request.ts:73, packages/transport-http/test/errors.test.ts:142 -->

## Steps

- **S1** The path below the protocol base must be one of the six routes.
- **S2** `/live` is answered as 422 to a plain request; a WebSocket upgrade never reaches this page.
- **S3** `/invoke` and `/batch` take POST only, `/subscribe` takes GET or POST, `/surface` and `/capabilities` take GET or HEAD. Another method gets 405 with an `Allow` header.
- **S4** `/invoke` reads its body on the linked page.
- **S5** The invoke request is read and answered on the linked page.
- **S6** `/batch` runs up to 20 invocations in order.
- **S7** The batch is answered on the linked page.
- **S8** `/subscribe` opens a server-sent event stream for a subscription.
- **S9** The subscription is answered on the linked page.
- **S10** `/surface` and `/capabilities` are answered on the linked page.

<!-- src: packages/transport-http/src/serve-request.ts:45-82, packages/transport-http/src/batch-endpoint.ts:11-14, packages/transport-http/src/subscribe-endpoint.ts:25-52 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-http/src/serve-request.ts:45-82 -->

## Where to go next

- [Read the invoke request](read-the-invoke-request.md): the invoke path reads its body next.
- [Answer a batch request](answer-a-batch-request.md): up to 20 invocations in one request.
- [Answer a subscribe request](answer-a-subscribe-request.md): a subscription as a server-sent event stream.
- [Answer a surface or capabilities request](answer-a-surface-or-capabilities-request.md): the surface and the capabilities.
- [Route the request](route-the-request.md): the page that sends a request here.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
