# Handle a request at the host

<!-- page: template=flow-page/1 head=cffde504 -->

The HTTP host takes every request, refuses it while it stops, answers its own probes and hands every other request to the router.

<!-- src: packages/transport-http/src/create-dispatcher.ts:28-41, packages/transport-http/src/create-dispatcher.ts:43-80 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A client sends a request"])
  S1{"Host accepts requests?"}
  S2{"Health or ready path without ticket?"}
  S3{"Path is health?"}
  S4[["Answer a readiness probe"]]
  S5[["Route the request inside the span"]]
  S6{"Routing throws a failure?"}
  S7["Decorate and compress the answer"]
  E1(["E1: core.unavailable 503"])
  E2(["E2: ok 200"])
  E3(["E3: continues"])
  E4(["E4: core.internal 500"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| S5
  S2 -->|"yes"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 --> E3
  S5 --> S6
  S6 -->|"yes"| E4
  S6 -->|"no"| S7
  S7 --> E5
  click S4 href "answer-a-readiness-probe.md"
  click S5 href "../../../../docs/concepts/route-the-request.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1,E4 err
  class E3,E5 neutral
  class S4,S5 link
```

Links in the diagram: [Answer a readiness probe](answer-a-readiness-probe.md), [Route the request inside the span](../../../../docs/concepts/route-the-request.md).

## Endings

| End | Result             | When                                                                            | The caller receives                                                          | Proved by                                                                                                                     |
| --- | ------------------ | ------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable` | The host has begun to stop.                                                     | 503 with `Retry-After: 1` and the message "The server is shutting down."     | [lifecycle.test.ts](../../test/lifecycle.test.ts): "drains an in-flight request, then refuses new ones with 503"              |
| E2  | `ok`               | `GET /_keelwerk/health` arrives without a `ticket` query member.                | 200 with `{ "status": "ok" }`; no session opens.                             | [protocol.test.ts](../../test/protocol.test.ts): "answers health and ready without a session"                                 |
| E3  | `continues`        | `GET /_keelwerk/ready` arrives without a `ticket` query member.                 | The answer of the readiness probe, decorated and compressed like any answer. | [protocol.test.ts](../../test/protocol.test.ts): "answers health and ready without a session"                                 |
| E4  | `core.internal`    | The router throws a failure that is not a keelwerk error.                       | 500 in the error envelope, with the detail redacted.                         | [errors.test.ts](../../test/errors.test.ts): "turns a thrown error into a redacted internal answer"                           |
| E5  | `continues`        | Any other request, or a health or ready request that carries a `ticket` member. | The answer of the route, decorated, and compressed unless it is a stream.    | [protocol.test.ts](../../test/protocol.test.ts): "invokes an action through host.fetch and echoes the version and request id" |

<!-- src: packages/transport-http/src/create-dispatcher.ts:54-64, packages/transport-http/src/create-dispatcher.ts:28-41, packages/transport-http/src/create-dispatcher.ts:69-76, packages/transport-http/src/health-routes.ts:4-6, packages/transport-http/test/lifecycle.test.ts:8, packages/transport-http/test/protocol.test.ts:265, packages/transport-http/test/errors.test.ts:99, packages/transport-http/test/protocol.test.ts:13 -->

## Steps

- **S1** The host counts each request in flight. Once it stops, a new request is refused with `Retry-After: 1`. An accepted request opens the host span. When a valid `traceparent` header came in, the span of that header is the parent of the host span and the trace continues.
- **S2** A `ticket` member in the query of a probe path sends the request to the router, which refuses and spends the ticket like on any other path under `/_keelwerk/`.
- **S3** The health answer needs no session and runs no check.
- **S4** The readiness probe asks the deployment whether it is ready.
- **S5** Every other request goes to the router, which picks an endpoint of the invocation protocol, a mounted route or an upgrade. The host span is the active context while it works, so every span the request opens below it joins one trace.
- **S6** A thrown failure becomes an error answer with `statusOfError`'s status.
- **S7** The answer gets its decoration, then compression unless the request is a stream. One span and the request metrics close with the status, 101 for an upgrade. The in-flight count drops in every case.

<!-- src: packages/transport-http/src/create-dispatcher.ts:26-38, packages/transport-http/src/create-dispatcher.ts:65-79, packages/transport-http/src/create-request-telemetry.ts:9-19, packages/transport-http/src/create-request-telemetry.ts:36-52, packages/transport-http/src/create-request-telemetry.ts:93, packages/transport-http/src/error-response.ts:16 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-http/src/create-dispatcher.ts:43-80 -->

## Where to go next

- [Answer a readiness probe](answer-a-readiness-probe.md): a ready request without a ticket.
- [Route the request](../../../../docs/concepts/route-the-request.md): every other request.
- [Stop the host](stop-the-host.md): the host refuses new requests.
- [Open a subscription stream](open-a-subscription-stream.md): a request to the subscribe endpoint.
- [Read the client address behind a proxy](read-the-client-address-behind-a-proxy.md): the address a request on a socket carries.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
