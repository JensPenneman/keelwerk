# Open an action call

<!-- page: template=flow-page/1 head=a1eff492 -->

An HTTP request starts the call; the host refuses what it cannot serve and reads the body within its limits before a session opens.

<!-- src: packages/transport-http/src/create-dispatcher.ts:38, packages/transport-http/src/serve-request.ts:205-236 -->

Reached from: [Life of an action call](life-of-an-action-call.md).

## Diagram

```mermaid
flowchart TD
  START(["An HTTP request reaches the host"])
  S1["Record the request id and version"]
  S2{"Is the server shutting down?"}
  S3{"Ticket refused by its rule?"}
  S4{"Method is TRACE?"}
  S5{"Method reads a body?"}
  S6{"Length declared?"}
  S7{"Declared length above maxBodyBytes?"}
  S8{"Declared length above budget left?"}
  S9{"Streamed bytes above maxBodyBytes?"}
  S10{"Bytes above the body budget?"}
  E1(["E1: core.unavailable 503"])
  E2(["E2: core.ticket_invalid 401"])
  E3(["E3: core.unsupported 405"])
  E4(["E4: core.payload_too_large 413"])
  E5(["E5: core.unavailable 503"])
  E6(["E6: core.payload_too_large 413"])
  E7(["E7: core.unavailable 503"])
  E8(["E8: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 -->|"no"| E8
  S5 -->|"yes"| S6
  S6 -->|"yes"| S7
  S6 -->|"no"| S9
  S7 -->|"yes"| E4
  S7 -->|"no"| S8
  S8 -->|"yes"| E5
  S8 -->|"no"| S9
  S9 -->|"yes"| E6
  S9 -->|"no"| S10
  S10 -->|"yes"| E7
  S10 -->|"no"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E8 neutral
  class E1,E2,E3,E4,E5,E6,E7 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unavailable` | The server is shutting down. | 503 with `Retry-After: 1` and the message "The server is shutting down." | [lifecycle.test.ts](../../packages/transport-http/test/lifecycle.test.ts): "drains an in-flight request, then refuses new ones with 503" |
| E2 | `core.ticket_invalid` | A `ticket` sits on a request other than `GET /_keelwerk/v1/subscribe`. | 401 with the message "The stream ticket is not valid."; a well-formed ticket is spent. | [subscribe-tickets.test.ts](../../packages/transport-http/test/subscribe-tickets.test.ts): "a ticket on /invoke or in a POST subscribe is 401 and spent at once, a bound one too"; [tenant-path.test.ts](../../packages/transport-http/test/tenant-path.test.ts): "refuses a ticket on a reserved endpoint below the tenant prefix" |
| E3 | `core.unsupported` | The method is `TRACE`. | 405 with the `Allow` list `GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS, QUERY` and "The host does not serve TRACE." | [mounted-empty-body.test.ts](../../packages/transport-http/test/mounted-empty-body.test.ts): "is answered 405 core.unsupported by the host, and no handler runs: %s" |
| E4 | `core.payload_too_large` | The declared content length is above `maxBodyBytes`. | 413 with the message "The request body is too large."; the body is cancelled. | [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "answers 413 core.payload_too_large above the limit, declared or streamed" |
| E5 | `core.unavailable` | The declared length does not fit the body budget that is left. | 503 with `Retry-After: 1` and "The server is reading too many request bodies; try again shortly."; the body is cancelled. | [body-budget.test.ts](../../packages/transport-http/test/body-budget.test.ts): "refuses a body whose declared length does not fit with 503 core.unavailable and Retry-After, without reading it; serves it once the first ends" |
| E6 | `core.payload_too_large` | The streamed body grows above `maxBodyBytes` while it is read. | 413 with the message "The request body is too large."; the reader is cancelled. | [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "answers 413 core.payload_too_large above the limit, declared or streamed" |
| E7 | `core.unavailable` | The body budget refuses bytes as they arrive. | 503 with `Retry-After: 1` and the message "The server is reading too many request bodies; try again shortly." | none |
| E8 | `continues` | The checks pass; the call goes on to [Start the session of a call](start-the-session-of-a-call.md). | No answer is sent on this page. | [mounted-empty-body.test.ts](../../packages/transport-http/test/mounted-empty-body.test.ts): "hands the handler a body of exactly the limit whole"; [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "accepts a body at the limit" |

<!-- src: packages/transport-http/src/create-dispatcher.ts:54-63, packages/transport-http/src/ticket-refusal.ts:16-21, packages/transport-http/src/serve-request.ts:205-221, packages/transport-http/src/body-limit.ts:4-9, packages/transport-http/src/body-limit.ts:24-28, packages/transport-http/src/body-limit.ts:34-37, packages/transport-http/src/body-limit.ts:41-50, packages/transport-http/src/body-limit.ts:51-55, packages/transport-http/src/error-response.ts:10-35, packages/core/src/http/status-of-error.ts:3-37, packages/transport-http/test/lifecycle.test.ts:22, packages/transport-http/test/subscribe-tickets.test.ts:54, packages/transport-http/test/tenant-path.test.ts:166, packages/transport-http/test/mounted-empty-body.test.ts:106-114, packages/transport-http/test/errors.test.ts:197, packages/transport-http/test/body-budget.test.ts:67, packages/transport-http/test/mounted-empty-body.test.ts:153, packages/transport-http/test/errors.test.ts:222 -->

## Steps

- **S1** The request state takes the request id, the parsed `traceparent` and the version the request names, before routing.
- **S2** Every request is refused while the lifecycle drains, before routing and before any body is read.
- **S3** A `ticket` query member is refused under `/_keelwerk/`, also below a tenant prefix, unless the request is `GET /_keelwerk/v1/subscribe` with one well-formed value. A refused ticket is spent first.
- **S4** A `TRACE` request is answered before the body is read, and no handler runs.
- **S5** Every method except `GET` and `HEAD` reads a body; the other methods skip the read and continue.
- **S6** A request with a declared content length goes to the two declared checks; a request without one goes to the streamed checks.
- **S7** A declared length above `maxBodyBytes` is refused before any byte is read, and the body is cancelled.
- **S8** A declared length above the bytes left in the body budget is refused before any byte is read, and the body is cancelled.
- **S9** A streamed body that grows above `maxBodyBytes` is refused, and the reader is cancelled.
- **S10** Bytes that do not fit the body budget as they arrive are refused. The budget bytes taken are given back when the read ends, however it ends.

<!-- src: packages/transport-http/src/create-dispatcher.ts:38, packages/transport-http/src/create-dispatcher.ts:43-53, packages/transport-http/src/create-dispatcher.ts:54-63, packages/transport-http/src/serve-request.ts:205-212, packages/transport-http/src/serve-request.ts:216-221, packages/transport-http/src/serve-request.ts:223-236, packages/transport-http/src/carries-ticket.ts:6-16, packages/transport-http/src/body-limit.ts:24-28, packages/transport-http/src/body-limit.ts:34-37, packages/transport-http/src/body-limit.ts:41-50, packages/transport-http/src/body-limit.ts:51-55, packages/transport-http/src/body-limit.ts:67-69 -->

## Settings and limits

- `maxBodyBytes`: option of the HTTP host, integer `1` to no upper limit, default `1048576` (1 MiB); the largest request body the host reads.
- `maxBodyBytesInFlight`: option of the HTTP host, value at least `maxBodyBytes`, default the larger of `67108864` (64 MiB) and `4` times `maxBodyBytes`; bytes read at once on the TCP listener.
- The `Retry-After` header of `1` second on the shutdown answer and on the two body budget answers; fixed.

<!-- src: packages/transport-http/src/default-max-body-bytes.ts:2, packages/transport-http/src/host-bounds.ts:20-22, packages/transport-http/src/host-bounds.ts:37, packages/transport-http/src/host-bounds.ts:48, packages/transport-http/src/host-bounds.ts:53-55, packages/transport-http/src/http-host-options.ts:33, packages/transport-http/src/body-limit.ts:4-9, packages/transport-http/src/create-dispatcher.ts:54-63, packages/transport-http/src/serve-request.ts:226-232, packages/transport-http/test/host-bounds.test.ts:59-61 -->

## Where to go next

- [Start the session of a call](start-the-session-of-a-call.md): the session opens for a request that passes these checks.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
