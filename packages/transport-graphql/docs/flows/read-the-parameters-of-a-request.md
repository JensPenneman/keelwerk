# Read the parameters of a request

<!-- page: template=flow-page/1 head=a1eff492 -->

The transport checks each request of a body for its query text, operation name and variables; the same check runs on a WebSocket subscribe.

<!-- src: packages/transport-graphql/src/request/graphql-params-of.ts:28-58 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Answer a GraphQL request](answer-a-graphql-request.md), [Open a subscription socket](open-a-subscription-socket.md).

## Diagram

```mermaid
flowchart TD
  START(["A parsed body reaches the check"])
  S1{"Is the item a JSON object?"}
  S2{"Is query a string?"}
  S3{"Does extensions name a persisted query?"}
  S4{"Is operationName a string or null?"}
  S5{"Are variables an object or null?"}
  S6{"Do variables nest at most 64 levels?"}
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.malformed_request 400"])
  E3(["E3: core.malformed_request 400"])
  E4(["E4: core.malformed_request 400"])
  E5(["E5: core.malformed_request 400"])
  E6(["E6: core.malformed_request 400"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| S4
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| E2
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"no"| E6
  S6 -->|"yes"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

| End | Result                   | When                                                                 | The caller receives                                              | Proved by                                                                                                                  |
| --- | ------------------------ | -------------------------------------------------------------------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.malformed_request` | An item of the body is not a JSON object.                            | 400: "A GraphQL request must be a JSON object."                  | `packages/transport-graphql/src/request/graphql-params-of.ts:34`                                                           |
| E2  | `core.malformed_request` | `query` is missing or not a string, and no persisted query is named. | 400: "A GraphQL request needs a `query` string."                 | `packages/transport-graphql/src/request/graphql-params-of.ts:36-43`                                                        |
| E3  | `core.malformed_request` | `query` is not a string and `extensions.persistedQuery` is set.      | 400: "Persisted operations are not served; send the query text." | [limits.test.ts](../../test/limits.test.ts): "a persisted operation without query is malformed"                            |
| E4  | `core.malformed_request` | `operationName` is neither a string nor `null`.                      | 400: "`operationName` must be a string."                         | `packages/transport-graphql/src/request/graphql-params-of.ts:44-46`                                                        |
| E5  | `core.malformed_request` | `variables` is neither a JSON object nor `null`.                     | 400: "`variables` must be a JSON object."                        | [limits.test.ts](../../test/limits.test.ts): "an unparsable body, an empty batch and bad variables are malformed"          |
| E6  | `core.malformed_request` | `variables` nest deeper than 64 levels.                              | 400: "The variables nest deeper than 64 levels." Nothing runs.   | [limits-pages.test.ts](../../test/limits-pages.test.ts): "variables nested deeper than 64 levels are malformed, never run" |
| E7  | `continues`              | Every item passes the checks.                                        | The call goes on to the check of the documents.                  | [limits.test.ts](../../test/limits.test.ts): "a batch answers one answer per document, in order"                           |

<!-- src: packages/transport-graphql/src/request/graphql-params-of.ts:34, packages/transport-graphql/src/request/graphql-params-of.ts:36-43, packages/transport-graphql/src/request/graphql-params-of.ts:44-46, packages/transport-graphql/src/request/graphql-params-of.ts:47-49, packages/transport-graphql/src/request/graphql-params-of.ts:50-52, packages/transport-graphql/src/request/graphql-params-of.ts:53-57, packages/transport-graphql/test/limits.test.ts:194, packages/transport-graphql/test/limits.test.ts:205, packages/transport-graphql/test/limits-pages.test.ts:166, packages/transport-graphql/test/limits.test.ts:236 -->

## Steps

- **S1** Each item of a batch, or the single body value, is checked on its own.
- **S2** A request carries its operation as the `query` text. A request that sends only an identifier of a stored operation has no `query`.
- **S3** Persisted operations are not served, so the answer asks for the query text.
- **S4** A missing `operationName` is allowed.
- **S5** Missing or `null` variables are allowed.
- **S6** The nesting is counted with its own stack, so no depth can overflow it.

<!-- src: packages/transport-graphql/src/request/graphql-params-of.ts:15-26, packages/transport-graphql/src/request/graphql-params-of.ts:33-52 -->

## Settings and limits

- At most 64 levels of nesting in `variables`; one request.

<!-- src: packages/transport-graphql/src/request/graphql-params-of.ts:13 -->

## Where to go next

- [Check the documents of a request](check-the-documents-of-a-request.md): parse, measure and validate the query texts.
- [Answer a GraphQL request](answer-a-graphql-request.md): the flow this step belongs to.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
