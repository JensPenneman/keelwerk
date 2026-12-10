# Answer with a problem

<!-- page: template=flow-page/1 head=a1eff492 -->

An error raised while serving a request becomes a problem document, with a status taken from the kind of the error.

<!-- src: packages/transport-rest/src/create-rest-handler.ts:122-143, packages/transport-rest/src/problem-details.ts:21-50 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Serve a request](serve-a-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A part raises an error"])
  S1{"Error is a keelwerk error?"}
  S2["Wrap it as core.internal"]
  S3{"Error kind is internal?"}
  S4["Log it with its cause"]
  S5{"Status is 401?"}
  S6{"Code is core.quota_exceeded?"}
  S7{"Wait asked on 429 or 503?"}
  E1(["E1: core.internal 500"])
  E2(["E2: core.unauthenticated 401"])
  E3(["E3: core.quota_exceeded 429"])
  E4(["E4: passed through"])
  E5(["E5: passed through"])
  START --> S1
  S1 -->|"no"| S2
  S1 -->|"yes"| S3
  S2 --> S3
  S3 -->|"yes"| S4
  S4 --> E1
  S3 -->|"no"| S5
  S5 -->|"yes"| E2
  S5 -->|"no"| S6
  S6 -->|"yes"| E3
  S6 -->|"no"| S7
  S7 -->|"yes"| E4
  S7 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START,E4,E5 neutral
  class E1,E2,E3 err
```

## Endings

| End | Result                 | When                                                      | The caller receives                                                                         | Proved by                                                                                                                                   |
| --- | ---------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal`        | The error is of kind `internal`, or is no keelwerk error. | 500 problem: "Internal server error."; the cause stays out of the body.                     | [problems.test.ts](../../test/problems.test.ts): "an unexpected failure is internal and its cause stays out of the body"                    |
| E2  | `core.unauthenticated` | The error is of kind `unauthenticated`.                   | 401 problem with `WWW-Authenticate: Bearer`.                                                | [problems.test.ts](../../test/problems.test.ts): "a %s error is RFC 9457 with status %#"                                                    |
| E3  | `core.quota_exceeded`  | The error is `core.quota_exceeded`.                       | 429 problem with no `Retry-After` header.                                                   | [problems.test.ts](../../test/problems.test.ts): "quota exhaustion carries no Retry-After"                                                  |
| E4  | `passed through`       | The error asks for a wait and its status is 429 or 503.   | A problem with the status of its kind and `Retry-After` in whole seconds, rounded up.       | [quotas.test.ts](../../test/quotas.test.ts): "over the request rate: 429 core.rate_limited with Retry-After, the other tenant still served" |
| E5  | `passed through`       | Any other error.                                          | A problem with the status of its kind: 400, 403, 404, 409, 412, 413, 422 or 501 among them. | `packages/core/src/http/status-of-error.ts:10-30`                                                                                           |

<!-- src: packages/transport-rest/src/create-rest-handler.ts:122-143, packages/transport-rest/src/problem-details.ts:21-50, packages/core/src/http/status-of-error.ts:11-50, packages/transport-rest/test/problems.test.ts:100, packages/transport-rest/test/problems.test.ts:31, packages/transport-rest/test/problems.test.ts:86, packages/transport-rest/test/quotas.test.ts:69, packages/transport-rest/test/problems.test.ts:71, packages/core/src/http/status-of-error.ts:10-30 -->

## Steps

- **S3** An internal error is logged once as "The REST request failed." with the request id, the code and the cause.
- **S5** The body holds `type`, an absolute URI to the problem page under the mount path, `title`, `status`, `detail`, `instance` (the request id as a `urn:uuid`) and `requestId`, besides the wire form of the error. What a caller sees of the error depends on the audience of the session: an operator sees the unredacted internal message and the rules. The headers carry `Content-Type: application/problem+json`, `X-Request-Id` and `Keelwerk-Version`.

<!-- src: packages/transport-rest/src/create-rest-handler.ts:129-142, packages/transport-rest/src/problem-details.ts:21-50, packages/transport-rest/test/problems.test.ts:107 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-rest/src/problem-details.ts:21-50 -->

## Where to go next

- [Serve a request](serve-a-request.md): the flow that raises the errors.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
