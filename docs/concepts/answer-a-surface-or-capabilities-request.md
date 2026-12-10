# Answer a surface or capabilities request

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller reads the surface of the app at its API version, or the capabilities of the deployment.

<!-- src: packages/transport-http/src/surface-endpoint.ts:16-32, packages/transport-http/src/capabilities-endpoint.ts:8-19 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Choose the protocol endpoint](choose-the-protocol-endpoint.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller asks for the surface"])
  S1{"Request is for /surface?"}
  S2{"If-None-Match equals the surface hash?"}
  S3[["Life of an action call"]]
  S4{"core.capabilities answered?"}
  E1(["E1: ok 304"])
  E2(["E2: ok 200"])
  E3(["E3: shared"])
  E4(["E4: ok 200"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 -->|"yes"| E1
  S2 -->|"no"| E2
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| E4
  click S3 href "life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2,E4 ok
  class S3 link
```

Links in the diagram: [Life of an action call](life-of-an-action-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | `If-None-Match` matches the surface hash. | 304 with no body and the `ETag` header. | [protocol.test.ts](../../packages/transport-http/test/protocol.test.ts): "serves the surface with an ETag and answers 304 for a matching If-None-Match" |
| E2 | `ok` | `If-None-Match` is absent or differs. | 200 with the surface at the session's API version; its hash is the `ETag`. | [protocol.test.ts](../../packages/transport-http/test/protocol.test.ts): "serves the surface with an ETag and answers 304 for a matching If-None-Match" |
| E3 | `shared` | The invocation of `core.capabilities` ends in an error. | The error of the common steps or of the action, with its own status and code. | none |
| E4 | `ok` | The invocation of `core.capabilities` succeeds. | 200 with the value of `core.capabilities`. | [protocol.test.ts](../../packages/transport-http/test/protocol.test.ts): "serves core.capabilities" |

<!-- src: packages/transport-http/src/surface-endpoint.ts:17-28, packages/transport-http/src/capabilities-endpoint.ts:8-18, packages/transport-http/test/protocol.test.ts:238, packages/transport-http/test/protocol.test.ts:253 -->

## Steps

- **S1** `/surface` and `/capabilities` take `GET` or `HEAD`.
- **S2** The surface carries `cache-control: private, no-cache` and its hash as `ETag`; a matching `If-None-Match` gets 304.
- **S3** `/capabilities` invokes `core.capabilities`, which passes the common steps of an action call.
- **S4** An error of that invocation is answered as it ended; the value of a success is the answer.

<!-- src: packages/transport-http/src/surface-endpoint.ts:17-28, packages/transport-http/src/capabilities-endpoint.ts:8-18 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-http/src/surface-endpoint.ts:17-28 -->

## Where to go next

- [Choose the protocol endpoint](choose-the-protocol-endpoint.md): the page that sends a request here.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
