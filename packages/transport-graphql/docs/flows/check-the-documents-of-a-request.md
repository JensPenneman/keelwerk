# Check the documents of a request

<!-- page: template=flow-page/1 head=a1eff492 -->

The transport parses, measures and validates every query text of a request, and gates subscriptions, before any resolver runs.

<!-- src: packages/transport-graphql/src/request/prepare-documents.ts:35-92, packages/transport-graphql/src/mount/create-graphql-handler.ts:129-144 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Answer a GraphQL request](answer-a-graphql-request.md), [Open a subscription socket](open-a-subscription-socket.md).

## Diagram

```mermaid
flowchart TD
  START(["The parameters of a request pass"])
  S1{"Does every query text parse?"}
  S2[["Measure the selection of a request"]]
  S3{"Does every document validate?"}
  S4{"Subscription batched or without stream Accept?"}
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.unsupported 406"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| E4
  click S2 href "measure-the-selection-of-a-request.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E1,E2,E3 err
  class S2 link
```

Links in the diagram: [Measure the selection of a request](measure-the-selection-of-a-request.md).

## Endings

| End | Result                   | When                                                                                | The caller receives                                                                                        | Proved by                                                                                                                                                                                                                                                                                                           |
| --- | ------------------------ | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.malformed_request` | A query text has a syntax error that is not the token limit.                        | 400 with the message of the syntax error.                                                                  | [limits.test.ts](../../test/limits.test.ts): "a syntax error is malformed and a path other than the root is not found"                                                                                                                                                                                              |
| E2  | `core.validation`        | A document breaks a rule of the schema.                                             | 422 with the first message and one issue per error, at most 25, with no suggestion of a neighbouring name. | [limits.test.ts](../../test/limits.test.ts): "a validation error is a core.validation answer with every message and no suggestion"; [failures.test.ts](../../test/failures.test.ts): "an unknown field names no neighbouring field"                                                                                 |
| E3  | `core.unsupported`       | The request runs a subscription in a batch, or without `Accept: text/event-stream`. | 406: "A subscription is sent alone, with Accept: text/event-stream, and is not part of a batch."           | [subscription-gate.test.ts](../../test/subscription-gate.test.ts): "without a stream Accept it is refused before any subscribe (406 core.unsupported)"; [subscription-gate.test.ts](../../test/subscription-gate.test.ts): "a batch that holds a subscription is refused before any subscribe, whatever its Accept" |
| E4  | `continues`              | The documents are valid and no subscription breaks the gate.                        | The call goes on to the introspection check and the execution.                                             | [batching.test.ts](../../test/batching.test.ts): "a page of loans loads its books with one get"                                                                                                                                                                                                                     |

<!-- src: packages/transport-graphql/src/request/prepare-documents.ts:23-33, packages/transport-graphql/src/request/prepare-documents.ts:76-90, packages/transport-graphql/src/mount/create-graphql-handler.ts:57-69, packages/transport-graphql/src/mount/create-graphql-handler.ts:133-144, packages/transport-graphql/test/limits.test.ts:219, packages/transport-graphql/test/limits.test.ts:226, packages/transport-graphql/test/failures.test.ts:103, packages/transport-graphql/test/subscription-gate.test.ts:33, packages/transport-graphql/test/subscription-gate.test.ts:57, packages/transport-graphql/test/batching.test.ts:35 -->

## Steps

- **S1** Each distinct query text is parsed once; a batch with the same text twice parses it once. A text over the token limit goes to the measure page.
- **S2** The whole batch is measured as one request, so the limits count across its documents.
- **S3** Validation uses the standard rules of the language, hides suggestions and stops at 25 errors.
- **S4** The operation that `operationName` names decides whether a request subscribes. The stream gate is the host's reading of `Accept`.

<!-- src: packages/transport-graphql/src/request/prepare-documents.ts:48-55, packages/transport-graphql/src/request/prepare-documents.ts:62-73, packages/transport-graphql/src/request/prepare-documents.ts:76-80, packages/transport-graphql/src/mount/create-graphql-handler.ts:57-69, packages/transport-graphql/src/mount/create-graphql-handler.ts:130-134 -->

## Settings and limits

- At most 25 validation errors are kept in one refusal.

<!-- src: packages/transport-graphql/src/request/prepare-documents.ts:79 -->

## Where to go next

- [Measure the selection of a request](measure-the-selection-of-a-request.md): the limits on tokens, depth, aliases, operations and cost.
- [Run a GraphQL operation](run-a-graphql-operation.md): the introspection check and the execution.
- [Answer a GraphQL request](answer-a-graphql-request.md): the flow this step belongs to.
- [Choose the Accept for Yoga](choose-the-accept-for-yoga.md): the Accept that Yoga gets after the stream gate.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
