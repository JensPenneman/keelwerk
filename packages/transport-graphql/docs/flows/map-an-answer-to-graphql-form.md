# Map an answer to GraphQL form

<!-- page: template=flow-page/1 head=a1eff492 -->

Every result of a query, a mutation or a subscription leaves Yoga with its errors in one form and, when a deprecated version or action was used, its notices.

<!-- src: packages/transport-graphql/src/errors/graphql-answer-of.ts:44-73, packages/transport-graphql/src/errors/keelwerk-errors-plugin.ts:10-36 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Run a GraphQL operation](run-a-graphql-operation.md), [Stream a subscription](stream-a-subscription.md).

## Diagram

```mermaid
flowchart TD
  START(["Yoga finishes an execution result"])
  S1{"Does the result hold errors?"}
  S2{"Does the error hold the keelwerk extension?"}
  S3{"Does the error have a path?"}
  S4["Map to a validation error"]
  S5["Map to an error of the taxonomy"]
  S6{"Does the context hold notices?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S6
  S2 -->|"yes"| S6
  S2 -->|"no"| S3
  S3 -->|"no"| S4
  S3 -->|"yes"| S5
  S4 --> S6
  S5 --> S6
  S6 -->|"no"| E1
  S6 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When                                         | The caller receives                                                                                                        | Proved by                                                                                                                                                                                                                                                        |
| --- | ------ | -------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | The context holds no notice.                 | The result with every error in the one form: `extensions.code` of its kind and `extensions.keelwerk` with the request id.  | [failures.test.ts](../../test/failures.test.ts): "an undeclared failure is in errors[] with extensions.code and keelwerk, requestId included"; [failures.test.ts](../../test/failures.test.ts): "a variable that does not coerce is a validation error"          |
| E2  | `ok`   | A deprecated API version or action was used. | The same result plus `extensions.keelwerk.deprecations`, each notice once; a stream carries them on its first result only. | [subscriptions-sse.test.ts](../../test/subscriptions-sse.test.ts): "a query at a deprecated version carries the notice"; [subscriptions-sse.test.ts](../../test/subscriptions-sse.test.ts): "a deprecated subscription puts its notice on the first result only" |

<!-- src: packages/transport-graphql/src/errors/graphql-answer-of.ts:55-73, packages/transport-graphql/src/errors/graphql-error-of.ts:30-47, packages/transport-graphql/test/failures.test.ts:34, packages/transport-graphql/test/failures.test.ts:111, packages/transport-graphql/test/subscriptions-sse.test.ts:160, packages/transport-graphql/test/subscriptions-sse.test.ts:126 -->

## Steps

- **S1** A result with no `errors` member keeps its shape. The plugin maps each result of an operation, and each result of a subscription in turn; a stream object itself is not changed.
- **S2** An error that a resolver threw already has its form and passes unchanged.
- **S3** An error with no path was raised before any field ran, such as a variable that does not coerce.
- **S4** It becomes `core.validation`: the engine's own message when the engine made it, else the fixed message "The variables do not fit their types.", so no runtime text reaches an answer.
- **S5** An error from a field is read as an error of the taxonomy. Anything nothing declared is internal: logged once with its cause, answered with the public message, no stack, no cause.
- **S6** The notices of the context are taken and the context is emptied: the session's version notice comes first, then the action notices, each one once.

<!-- src: packages/transport-graphql/src/errors/keelwerk-errors-plugin.ts:14-36, packages/transport-graphql/src/errors/graphql-answer-of.ts:10-12, packages/transport-graphql/src/errors/graphql-answer-of.ts:8, packages/transport-graphql/src/errors/graphql-answer-of.ts:14-31, packages/transport-graphql/src/errors/graphql-error-of.ts:19-48, packages/transport-graphql/src/errors/graphql-answer-of.ts:34-42 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-graphql/src/errors/graphql-answer-of.ts:55-73 -->

## Where to go next

- [Run a GraphQL operation](run-a-graphql-operation.md): the flow whose results this step maps.
- [Stream a subscription](stream-a-subscription.md): the stream whose results carry the notices once.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
