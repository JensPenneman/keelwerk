# Answer a GraphQL request

<!-- page: template=flow-page/1 head=a1eff492 -->

A client sends an HTTP request to the GraphQL path; the transport routes it, checks it, runs the operation and answers.

<!-- src: packages/transport-graphql/src/mount/mount-graphql.ts:44-60, packages/transport-graphql/src/mount/create-graphql-handler.ts:86-164 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md).

This page is the hub of the request: the refusals of reading, checking and running a request are on the pages it links to.

## Diagram

```mermaid
flowchart TD
  START(["A client calls the GraphQL path"])
  S1{"Is the endpoint closing?"}
  S2{"Does the API version exist?"}
  S3{"Is the path the endpoint root?"}
  S4{"Development GET asking for HTML?"}
  S5{"Is the method POST?"}
  S6[["Read a GraphQL request body"]]
  S7[["Read the parameters of a request"]]
  S8[["Check the documents of a request"]]
  S9[["Run a GraphQL operation"]]
  E1(["E1: core.unavailable 503"])
  E2(["E2: passed through"])
  E3(["E3: core.not_found 404"])
  E4(["E4: ok 200"])
  E5(["E5: core.unsupported 405"])
  E6(["E6: ok 200"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 --> S7
  S7 --> S8
  S8 --> S9
  S9 --> E6
  click S6 href "read-a-graphql-request-body.md"
  click S7 href "read-the-parameters-of-a-request.md"
  click S8 href "check-the-documents-of-a-request.md"
  click S9 href "run-a-graphql-operation.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2 neutral
  class E4,E6 ok
  class E1,E3,E5 err
  class S6,S7,S8,S9 link
```

Links in the diagram: [Read a GraphQL request body](read-a-graphql-request-body.md), [Read the parameters of a request](read-the-parameters-of-a-request.md), [Check the documents of a request](check-the-documents-of-a-request.md), [Run a GraphQL operation](run-a-graphql-operation.md).

## Endings

| End | Result             | When                                                                                                                                                                                                    | The caller receives                                                                                       | Proved by                                                                                                                                                                                                                           |
| --- | ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable` | The endpoint has started to close.                                                                                                                                                                      | 503 with the message "The API is shutting down." and the header `Retry-After: 1`.                         | [shutdown.test.ts](../../test/shutdown.test.ts): "after close starts a request answers unavailable and close waits for requests in flight"                                                                                          |
| E2  | `passed through`   | The session's API version has no mount, and the lookup throws.                                                                                                                                          | The status and code of the error the lookup threw, in the GraphQL error form.                             | `packages/transport-graphql/src/mount/create-graphql-handler.ts:94-99`                                                                                                                                                              |
| E3  | `core.not_found`   | The path under the mount is not the root.                                                                                                                                                               | 404 with the message "There is no GraphQL endpoint at this path."                                         | [limits.test.ts](../../test/limits.test.ts): "a syntax error is malformed and a path other than the root is not found"                                                                                                              |
| E4  | `ok`               | In development, a GET asks for `text/html`.                                                                                                                                                             | 200 with the GraphiQL page, its endpoint set to the mount path.                                           | [failures.test.ts](../../test/failures.test.ts): "GraphiQL only in development"; [yoga-wire.test.ts](../../test/yoga-wire.test.ts)                                                                                                  |
| E5  | `core.unsupported` | The method is not POST, and the request is not a development GET for HTML; a `HEAD` that asks for `text/event-stream` is answered 405 by the host after its origin check and never reaches the handler. | 405 with the message "GraphQL operations are sent with POST." and the header `Allow: POST`; nothing runs. | [limits.test.ts](../../test/limits.test.ts): "a GET query is 405 outside development"; [limits.test.ts](../../test/limits.test.ts): "a GET query never executes in development either"                                              |
| E6  | `ok`               | The body, the parameters and the documents pass and the operation runs.                                                                                                                                 | 200 with the JSON answer, one answer per document for a batch, or an event stream for a subscription.     | [limits.test.ts](../../test/limits.test.ts): "a batch answers one answer per document, in order"; [subscriptions-sse.test.ts](../../test/subscriptions-sse.test.ts): "answers head, then items with their state, and after resumes" |

<!-- src: packages/transport-graphql/src/mount/mount-graphql.ts:44-52, packages/transport-graphql/src/mount/create-graphql-handler.ts:94-99, packages/transport-graphql/src/mount/create-graphql-handler.ts:100-105, packages/transport-graphql/src/mount/create-graphql-handler.ts:106-114, packages/transport-graphql/src/mount/create-graphql-handler.ts:115-121, packages/transport-http/src/serve-request.ts:130-132, packages/transport-graphql/src/mount/create-graphql-handler.ts:153-160, packages/transport-graphql/src/mount/refusal-response.ts:16-22, packages/transport-graphql/test/shutdown.test.ts:9, packages/transport-graphql/test/limits.test.ts:219, packages/transport-graphql/test/failures.test.ts:196, packages/transport-graphql/test/yoga-wire.test.ts:78, packages/transport-graphql/test/limits.test.ts:174, packages/transport-graphql/test/limits.test.ts:184, packages/transport-graphql/test/limits.test.ts:236, packages/transport-graphql/test/subscriptions-sse.test.ts:47 -->

## Steps

- **S1** The handler the transport registers counts the requests in flight. After `close` starts, every new request is refused before any other step.
- **S2** The handler takes the mount of the session's API version. Each version has its own schema and its own Yoga instance.
- **S3** The path left after the mount prefix must be `/`.
- **S4** GraphiQL is served only when the app runs in development. A GET outside development, or without `text/html`, goes on to S5.
- **S5** Only POST runs operations. A GET never executes one, in development too. A refusal adds `Allow: POST`.
- **S6** The body is read and bounded, see the linked page. A request lives until its answer ends; the work of the request stops with it.
- **S7** The parameters of each request in the body are checked, see the linked page.
- **S8** The documents are parsed, measured and validated before any resolver runs, see the linked page.
- **S9** Yoga runs the documents the gate checked. The answer carries the cookies the output hints name.

<!-- src: packages/transport-graphql/src/mount/mount-graphql.ts:42-60, packages/transport-graphql/src/mount/create-graphql-handler.ts:94-99, packages/transport-graphql/src/mount/create-graphql-handler.ts:100, packages/transport-graphql/src/mount/create-graphql-handler.ts:106-121, packages/transport-graphql/src/mount/create-graphql-handler.ts:122-160, packages/transport-graphql/src/mount/refusal-response.ts:19 -->

## Settings and limits

- `path`: static option of `graphqlTransport`, default `/graphql`; the route and the WebSocket upgrade use it.
- `Retry-After` is `1` second on a refusal while the endpoint closes.

<!-- src: packages/transport-graphql/src/mount/mount-graphql.ts:46, packages/transport-graphql/src/mount/mount-graphql.ts:61-66 -->

## Where to go next

- [Read a GraphQL request body](read-a-graphql-request-body.md): the body of a POST.
- [Read the parameters of a request](read-the-parameters-of-a-request.md): the query, operation name and variables.
- [Check the documents of a request](check-the-documents-of-a-request.md): parse, measure, validate.
- [Run a GraphQL operation](run-a-graphql-operation.md): the introspection check and the execution.
- [Choose the Accept for Yoga](choose-the-accept-for-yoga.md): the one Accept that Yoga negotiates with.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
