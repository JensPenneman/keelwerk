# Read a request body within its limits

<!-- page: template=flow-page/1 head=a1eff492 -->

The host reads the body of a request that can carry one, refuses one that is too large and keeps the bodies read at once within a shared budget.

<!-- src: packages/transport-http/src/body-limit.ts:11-70, packages/transport-http/src/create-body-budget.ts:5-24 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Route the request](../../../../docs/concepts/route-the-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A request with a body is read"])
  S1{"Declared length is within the limit?"}
  S2{"Request has a body stream?"}
  S3{"Declared length fits the budget?"}
  S4{"Streamed bytes stay within the limit?"}
  S5{"Budget takes the bytes read?"}
  S6["Join the chunks and give the budget back"]
  E1(["E1: core.payload_too_large 413"])
  E2(["E2: ok"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: core.payload_too_large 413"])
  E5(["E5: core.unavailable 503"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E6 ok
  class E1,E3,E4,E5 err
```

## Endings

| End | Result                   | When                                                                 | The caller receives                                                                            | Proved by                                                                                                                                                                                               |
| --- | ------------------------ | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.payload_too_large` | The `content-length` header is above `maxBodyBytes`.                 | 413; the body is cancelled unread.                                                             | [errors.test.ts](../../test/errors.test.ts): "answers 413 core.payload_too_large above the limit, declared or streamed"                                                                                 |
| E2  | `ok`                     | The request has no body stream, as for `GET`.                        | An empty body goes on to the route.                                                            | [mounted-empty-body.test.ts](../../test/mounted-empty-body.test.ts): "reads the empty string: GET, which carries no body member"                                                                        |
| E3  | `core.unavailable`       | The declared length is above what the body budget has left.          | 503 with `Retry-After: 1`: "The server is reading too many request bodies; try again shortly." | [body-budget.test.ts](../../test/body-budget.test.ts): "refuses a body whose declared length does not fit with 503 core.unavailable and Retry-After, without reading it; serves it once the first ends" |
| E4  | `core.payload_too_large` | The bytes streamed in pass `maxBodyBytes`, whatever the header said. | 413; the read is cancelled.                                                                    | [errors.test.ts](../../test/errors.test.ts): "answers 413 core.payload_too_large above the limit, declared or streamed"                                                                                 |
| E5  | `core.unavailable`       | A chunk cannot be taken from the budget.                             | 503 with `Retry-After: 1`; the read is cancelled.                                              | [body-budget.test.ts](../../test/body-budget.test.ts): "cuts a chunked body when it outgrows what is left"                                                                                              |
| E6  | `ok`                     | The body ends within both bounds.                                    | The bytes go on to the route.                                                                  | [mounted-empty-body.test.ts](../../test/mounted-empty-body.test.ts): "hands the handler a body of exactly the limit whole"                                                                              |

<!-- src: packages/transport-http/src/body-limit.ts:24-28, packages/transport-http/src/body-limit.ts:29-31, packages/transport-http/src/body-limit.ts:4-9, packages/transport-http/src/body-limit.ts:34-37, packages/transport-http/src/body-limit.ts:46-56, packages/transport-http/src/body-limit.ts:60-66, packages/transport-http/test/errors.test.ts:197, packages/transport-http/test/mounted-empty-body.test.ts:70, packages/transport-http/test/mounted-empty-body.test.ts:153, packages/transport-http/test/body-budget.test.ts:67, packages/transport-http/test/body-budget.test.ts:81 -->

## Steps

- **S1** The declared length is read from `content-length`; a missing header counts as 0. The header can be absent or false, so S4 counts the stream as well.
- **S2** A request without a body stream, such as `GET`, gives an empty body.
- **S3** Only a request that came in on the TCP listener meets the budget. The declared length takes nothing from the budget; a sender that sends nothing holds nothing.
- **S4** Each chunk adds to the total as it arrives.
- **S5** Each chunk's bytes are taken from the budget as they arrive. A body that does not fit is cut with 503 even in mid-upload.
- **S6** The bytes taken are given back when the read ends, however it ends.

<!-- src: packages/transport-http/src/body-limit.ts:24, packages/transport-http/src/body-limit.ts:11-18, packages/transport-http/src/body-limit.ts:34, packages/transport-http/src/serve-request.ts:226-232, packages/transport-http/src/body-limit.ts:46-57, packages/transport-http/src/body-limit.ts:67-69, packages/transport-http/test/body-budget.test.ts:101, packages/transport-http/test/body-budget.test.ts:91 -->

## Settings and limits

- `maxBodyBytes`: option of `httpHost`, positive integer, default `1048576`; the largest body a request may carry.
- `maxBodyBytesInFlight`: option of `httpHost`, positive integer of at least `maxBodyBytes`, default the larger of `67108864` and 4 times `maxBodyBytes`; the bytes of request bodies the TCP listener reads at once.
- Requests through `host.fetch` and the operator socket read bodies outside the budget.

<!-- src: packages/transport-http/src/host-bounds.ts:37, packages/transport-http/src/host-bounds.ts:48, packages/transport-http/src/host-bounds.ts:53-55, packages/transport-http/test/body-budget.test.ts:112 -->

## Where to go next

- [Route the request](../../../../docs/concepts/route-the-request.md): the host reads the body while it routes.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
