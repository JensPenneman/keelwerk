# Answer a batch request

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller posts up to 20 invocations in one request; each runs in order and answers on its own.

<!-- src: packages/transport-http/src/batch-endpoint.ts:11-50 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Choose the protocol endpoint](choose-the-protocol-endpoint.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller posts to /batch"])
  S1{"Body is JSON with an invocations list?"}
  S2{"At most 20 invocations?"}
  S3{"Every invocation has the request shape?"}
  S4[["Read the invoke request"]]
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.malformed_request 400"])
  E4(["E4: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> E4
  click S4 href "read-the-invoke-request.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
  class S4 link
```

Links in the diagram: [Read the invoke request](read-the-invoke-request.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.malformed_request` | The body is not valid JSON, or has no `invocations` list. | 400 with "The body is not valid JSON." or an issue at `invocations`: "Expected a list of invocations." | none |
| E2 | `core.validation` | The list holds more than 20 invocations. | 422: "A batch holds at most 20 invocations.", with an issue at `invocations` that names the count. | [protocol.test.ts](../../packages/transport-http/test/protocol.test.ts): "refuses 21 invocations and accepts 20" |
| E3 | `core.malformed_request` | An invocation is no object, has no action reference, or has a command id or `prefer` of the wrong form. | 400 with an issue at the member, for example `invocations.0.action`. | none |
| E4 | `ok` | Every invocation has been run. | 200 with `results`, one per invocation in order, each a success or an error as that invocation ended. | [protocol.test.ts](../../packages/transport-http/test/protocol.test.ts): "runs invocations in order, each on its own" |

<!-- src: packages/transport-http/src/parse-json-body.ts:4-10, packages/transport-http/src/batch-endpoint.ts:17-23, packages/transport-http/src/batch-endpoint.ts:24-29, packages/transport-http/src/batch-endpoint.ts:30, packages/transport-http/src/parse-invoke-request.ts:10-38, packages/transport-http/src/batch-endpoint.ts:31-46, packages/transport-http/test/protocol.test.ts:224, packages/transport-http/test/protocol.test.ts:182 -->

## Steps

- **S1** The body is parsed as JSON and must be an object with an `invocations` list.
- **S2** A batch holds at most 20 invocations.
- **S3** Every invocation is checked for its shape before the first one runs.
- **S4** Each invocation runs as an invoke request, in order, through the common steps; an error of one is its own result and stops no other.

<!-- src: packages/transport-http/src/batch-endpoint.ts:14-49 -->

## Settings and limits

- At most `20` invocations in one batch; a fixed value.

<!-- src: packages/transport-http/src/batch-endpoint.ts:11 -->

## Where to go next

- [Read the invoke request](read-the-invoke-request.md): how each invocation is read.
- [Choose the protocol endpoint](choose-the-protocol-endpoint.md): the page that sends a request here.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
