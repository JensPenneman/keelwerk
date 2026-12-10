# Map an error to the wire

<!-- page: template=flow-page/1 head=a1eff492 -->

Every error that leaves a procedure or oRPC becomes an oRPC error that carries the wire error, so no answer lacks it.

<!-- src: packages/transport-orpc/src/errors/keelwerk-errors-interceptor.ts:59-77, packages/transport-orpc/src/errors/orpc-error-of.ts:26-55 -->

Reached from: [oRPC transport flows](README.md), [@keelwerk/transport-orpc](../../README.md), [Answer an oRPC request](answer-an-orpc-request.md), [Call a query or command](call-a-query-or-command.md), [Open a subscription](open-a-subscription.md).

## Diagram

```mermaid
flowchart TD
  START(["An error leaves a procedure or oRPC"])
  S1{"Error already carries a wire error?"}
  S2{"oRPC says BAD_REQUEST?"}
  S3{"oRPC says METHOD_NOT_SUPPORTED?"}
  S4{"oRPC says NOT_FOUND?"}
  S5{"Plain read error before the procedure?"}
  E1(["E1: passed through"])
  E2(["E2: core.malformed_request 400"])
  E3(["E3: core.unsupported 405"])
  E4(["E4: core.not_found 404"])
  E5(["E5: core.malformed_request 400"])
  E6(["E6: core.internal 500"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 -->|"yes"| E5
  S5 -->|"no"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3,E4,E5,E6 err
  class E1 neutral
```

## Endings

| End | Result                   | When                                                                                                                       | The caller receives                                                                | Proved by                                                                                                               |
| --- | ------------------------ | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through`         | The error is an oRPC error whose data holds `kind`, `code` and `requestId`.                                                | The error as it is.                                                                | [client.test.ts](../../test/client.test.ts): "a declared error is defined with its code and details"                    |
| E2  | `core.malformed_request` | oRPC raised `BAD_REQUEST`.                                                                                                 | 400.                                                                               | [errors.test.ts](../../test/errors.test.ts): "a malformed body is core.malformed_request 400"                           |
| E3  | `core.unsupported`       | oRPC raised `METHOD_NOT_SUPPORTED`.                                                                                        | 405: "This endpoint takes POST requests."                                          | [errors.test.ts](../../test/errors.test.ts): "GET is core.unsupported 405"                                              |
| E4  | `core.not_found`         | oRPC raised `NOT_FOUND`.                                                                                                   | 404.                                                                               | [errors.test.ts](../../test/errors.test.ts): "an unknown path is core.not_found 404"                                    |
| E5  | `core.malformed_request` | A `SyntaxError` or `TypeError` arrives before the procedure began: the body is no JSON, or the data does not fit its type. | 400.                                                                               | [errors.test.ts](../../test/errors.test.ts): "serialised data that does not fit its type is 400 core.malformed_request" |
| E6  | `core.internal`          | Any other error; a taxonomy error keeps its own code and status.                                                           | 500 with the public message and no cause; the error is logged once with its cause. | [errors.test.ts](../../test/errors.test.ts): "an internal error is logged once and keeps its cause out of the answer"   |

<!-- src: packages/transport-orpc/src/errors/keelwerk-errors-interceptor.ts:13-24, packages/transport-orpc/src/errors/keelwerk-errors-interceptor.ts:34-57, packages/transport-orpc/src/errors/keelwerk-errors-interceptor.ts:73-76, packages/transport-orpc/src/errors/orpc-error-of.ts:36-55, packages/transport-orpc/test/client.test.ts:57, packages/transport-orpc/test/errors.test.ts:116, packages/transport-orpc/test/errors.test.ts:105, packages/transport-orpc/test/errors.test.ts:124, packages/transport-orpc/test/errors.test.ts:183, packages/transport-orpc/test/errors.test.ts:133 -->

## Steps

- **S1** An oRPC error that this package built already holds the wire error and passes untouched.
- **S2** Every other error is mapped as the endings say, then built as an oRPC error with the status of its kind, or 405 for `core.unsupported`.
- **S3** The built error carries the wire error for the caller's audience plus the request id; the `details` of a declared error are encoded by its data node.
- **S4** An internal error is logged once with its request id, code and cause.
- **S5** The error is kept for the headers of the answer: 401 adds `WWW-Authenticate`; 429 and 503 add `Retry-After`, except for `core.quota_exceeded`.

<!-- src: packages/transport-orpc/src/errors/keelwerk-errors-interceptor.ts:73-76, packages/transport-orpc/src/errors/orpc-error-of.ts:12-55, packages/transport-orpc/src/mount/failure-headers.ts:5-11, packages/transport-orpc/test/errors.test.ts:92 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-orpc/src/errors/keelwerk-errors-interceptor.ts:67-77 -->

## Where to go next

- [oRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-orpc](../../README.md): what the package adds and how to use it.
