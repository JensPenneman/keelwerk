# Choose the Accept for Yoga

<!-- page: template=flow-page/1 head=a1eff492 -->

Yoga gets exactly one `Accept`: `text/event-stream` for a subscription and one JSON type for every other request.

<!-- src: packages/transport-graphql/src/mount/accept-for-yoga.ts:27-39 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Answer a GraphQL request](answer-a-graphql-request.md), [Check the documents of a request](check-the-documents-of-a-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A checked request reaches execution"])
  S1{"Does the request run a subscription?"}
  S2["Read the Accept header"]
  S3{"Does a UTF-8 range name a JSON type?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"yes"| E2
  S3 -->|"no"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3 ok
```

## Endings

| End | Result | When                                                                           | The caller receives                                                                                                      | Proved by                                                                                                                                                                                                                                                                                                                            |
| --- | ------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `ok`   | The request runs a subscription; the host has already admitted it as a stream. | Yoga is given `text/event-stream`, whatever the request's own `Accept` holds.                                            | [subscription-gate.test.ts](../../test/subscription-gate.test.ts): "Yoga is given text/event-stream whatever parameters the stream range carries"; [subscription-gate.test.ts](../../test/subscription-gate.test.ts): "one subscription that asks for text/event-stream streams, whatever else Accept names, and ends with its body" |
| E2  | `ok`   | The first range that names a JSON type, in UTF-8 or with no charset, is found. | Yoga is given that type: `application/json` or `application/graphql-response+json`; a wildcard means `application/json`. | [subscription-gate.test.ts](../../test/subscription-gate.test.ts): "a query that did not ask for a stream is never answered as one, whatever Yoga would match"                                                                                                                                                                       |
| E3  | `ok`   | The header is absent, or no range names a JSON type.                           | Yoga is given `application/json`.                                                                                        | [subscription-gate.test.ts](../../test/subscription-gate.test.ts): "a query that did not ask for a stream is never answered as one, whatever Yoga would match"                                                                                                                                                                       |

<!-- src: packages/transport-graphql/src/mount/accept-for-yoga.ts:36-37, packages/transport-graphql/src/mount/accept-for-yoga.ts:16-24, packages/transport-graphql/src/mount/accept-for-yoga.ts:24, packages/transport-graphql/test/subscription-gate.test.ts:108, packages/transport-graphql/test/subscription-gate.test.ts:90, packages/transport-graphql/test/subscription-gate.test.ts:125 -->

## Steps

- **S1** The handler decides by the operation the request names whether it subscribes. A subscription is admitted only when the host reads `Accept: text/event-stream`.
- **S2** A missing header reads as the empty text. White space is removed and the text is lower-cased.
- **S3** The ranges are read in order and `q` is ignored. A range with a charset other than UTF-8 is skipped. A wildcard names both JSON types and picks `application/json`.

<!-- src: packages/transport-graphql/src/mount/create-graphql-handler.ts:57-69, packages/transport-graphql/src/mount/create-graphql-handler.ts:133-134, packages/transport-graphql/src/mount/accept-for-yoga.ts:38, packages/transport-graphql/src/mount/accept-for-yoga.ts:1-25 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/mount/accept-for-yoga.ts:36-39 -->

## Where to go next

- [Check the documents of a request](check-the-documents-of-a-request.md): the stream gate that comes before.
- [Answer a GraphQL request](answer-a-graphql-request.md): the flow this step belongs to.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
