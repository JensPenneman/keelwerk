# Run a GraphQL operation

<!-- page: template=flow-page/1 head=a1eff492 -->

The transport runs the documents that passed the checks, asks the schema authority first when a document selects the schema, and answers.

<!-- src: packages/transport-graphql/src/mount/create-graphql-handler.ts:20-55, packages/transport-graphql/src/mount/create-graphql-handler.ts:145-164 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Answer a GraphQL request](answer-a-graphql-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A checked request reaches execution"])
  S1{"Does a document select the schema?"}
  S2{"Is core.introspect on the surface?"}
  S3[["Life of an action call"]]
  S4{"Does core.introspect allow the caller?"}
  S5["Yoga executes the documents"]
  S6{"Does execution throw?"}
  S7{"Is the answer an event stream?"}
  E1(["E1: core.not_found 404"])
  E2(["E2: passed through"])
  E3(["E3: passed through"])
  E4(["E4: ok 200"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S5
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"yes"| E3
  S6 -->|"no"| S7
  S7 -->|"no"| E4
  S7 -->|"yes"| E5
  click S3 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3 neutral
  class E4,E5 ok
  class E1 err
  class S3 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result           | When                                                                                        | The caller receives                                                                                                         | Proved by                                                                                                                                                                                                         |
| --- | ---------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.not_found` | A document selects `__schema` or `__type`, and the surface has no `core.introspect` action. | 404: "The schema is not served."                                                                                            | `packages/transport-graphql/src/mount/create-graphql-handler.ts:23-25`                                                                                                                                            |
| E2  | `passed through` | The call to `core.introspect` is refused, by a common step or by its own code.              | The status and code of that refusal, in the GraphQL error form; nothing runs.                                               | [failures.test.ts](../../test/failures.test.ts): "introspection is refused when core.introspect refuses, served when it answers"                                                                                  |
| E3  | `passed through` | Execution throws an error that Yoga does not catch.                                         | The status and code of the thrown error, in the GraphQL error form.                                                         | `packages/transport-graphql/src/mount/create-graphql-handler.ts:161-164`                                                                                                                                          |
| E4  | `ok`             | Every document runs and the answer is not an event stream.                                  | 200 with `data` and `errors`; for a batch one answer per document; `Set-Cookie` headers when an output hint names a cookie. | [requests.test.ts](../../test/requests.test.ts): "a masked field is null and named in _masked"; [commands.test.ts](../../test/commands.test.ts): "a command sets the cookie its hint names for a browser request" |
| E5  | `ok`             | The request runs a subscription and the answer is an event stream.                          | 200 with an event stream that stays open until the client leaves or the stream ends.                                        | [subscriptions-sse.test.ts](../../test/subscriptions-sse.test.ts): "answers head, then items with their state, and after resumes"                                                                                 |

<!-- src: packages/transport-graphql/src/mount/create-graphql-handler.ts:21-25, packages/transport-graphql/src/mount/create-graphql-handler.ts:146-152, packages/transport-graphql/src/mount/create-graphql-handler.ts:153-164, packages/transport-graphql/src/mount/create-graphql-handler.ts:45-54, packages/transport-graphql/src/mount/end-with-response.ts:6-37, packages/transport-graphql/test/failures.test.ts:148, packages/transport-graphql/test/requests.test.ts:26, packages/transport-graphql/test/commands.test.ts:231, packages/transport-graphql/test/subscriptions-sse.test.ts:47 -->

## Steps

- **S1** The check looks at every document of the request. The decision on the schema is made once for the request.
- **S2** The surface of the session's API version must list `core.introspect`, so the backend setting and the core rule decide in one place.
- **S3** The transport calls `core.introspect` with no input, under the session of the request.
- **S4** Only an answered call lets the introspection through.
- **S5** Yoga runs the documents as the gate checked them, without a second parse or validation. Each error it finds is answered in one form: `extensions.code` of its kind and `extensions.keelwerk` with the request id.
- **S6** An error nothing declared is internal: it is logged once with its cause, and the answer carries only the public message, no stack and no cause.
- **S7** The first result of an operation carries `extensions.keelwerk.deprecations` when a deprecated API version or action was used. The answer's work stops with the response; a stream ends when its body ends.

<!-- src: packages/transport-graphql/src/mount/create-graphql-handler.ts:146, packages/transport-graphql/src/mount/create-graphql-handler.ts:20-28, packages/transport-graphql/src/errors/graphql-error-of.ts:13-47, packages/transport-graphql/src/errors/graphql-answer-of.ts:44-73, packages/transport-graphql/src/mount/graphql-version-mounts.ts:36-50, packages/transport-graphql/src/mount/end-with-response.ts:6-37 -->

## Settings and limits

- At most 20 operations in one request; Yoga's batching limit uses the same number.

<!-- src: packages/transport-graphql/src/mount/graphql-version-mounts.ts:39, packages/core/src/surface/default-selection-limits.ts:9 -->

## Where to go next

- [Run a command field](run-a-command-field.md): a mutation field runs a command.
- [Resolve a node by id](resolve-a-node-by-id.md): `node` and `nodes` read rows by their public id.
- [Stream a subscription](stream-a-subscription.md): a subscription field streams events.
- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md): the steps every call to an action passes.
- [Map an answer to GraphQL form](map-an-answer-to-graphql-form.md): how each result gets its error form and notices.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
