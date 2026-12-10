# Answer a readiness probe

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller asks `GET /_keelwerk/ready` and learns whether the deployment's control store, placements and queue answer.

<!-- src: packages/transport-http/src/ready-response.ts:4-13 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Handle a request at the host](handle-a-request-at-the-host.md).

## Diagram

```mermaid
flowchart TD
  START(["A client asks GET /_keelwerk/ready"])
  S1["Ask the deployment if it is ready"]
  S2{"The answer is ready?"}
  E1(["E1: ok 200"])
  E2(["E2: core.unavailable 503"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2 err
```

## Endings

| End | Result             | When                                                                     | The caller receives                     | Proved by                                                                                     |
| --- | ------------------ | ------------------------------------------------------------------------ | --------------------------------------- | --------------------------------------------------------------------------------------------- |
| E1  | `ok`               | The deployment's ready check answers true, or the deployment gives none. | 200 with `{ "status": "ready" }`.       | none                                                                                          |
| E2  | `core.unavailable` | The ready check answers false or throws.                                 | 503 with `{ "status": "unavailable" }`. | [protocol.test.ts](../../test/protocol.test.ts): "answers health and ready without a session" |

<!-- src: packages/transport-http/src/ready-response.ts:5-13, packages/transport-http/src/http-host-deps.ts:33-34, packages/transport-http/test/protocol.test.ts:265 -->

## Steps

- **S1** The host calls the `ready` function the runtime hands it. Without one the deployment counts as ready. A throw counts as not ready.
- **S2** The status is 200 for ready and 503 otherwise. No session opens and no rule runs.

<!-- src: packages/transport-http/src/ready-response.ts:6-12, packages/transport-http/src/http-host-deps.ts:33-34 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-http/src/ready-response.ts:5-13 -->

## Where to go next

- [Handle a request at the host](handle-a-request-at-the-host.md): how a request reaches this probe.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
