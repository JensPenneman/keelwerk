# Serve a request

<!-- page: template=flow-page/1 head=a1eff492 -->

The host hands a request to the REST mount; the mount answers a page, an action route or a problem document.

<!-- src: packages/transport-rest/src/create-rest-handler.ts:151-202, packages/transport-rest/src/in-flight-handler.ts:14-33 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Route the request](../../../../docs/concepts/route-the-request.md).

## Diagram

```mermaid
flowchart TD
  START(["The host routes a request here"])
  S1{"Mount is closing?"}
  S2{"API version has a mount?"}
  S3{"Path has a route or page?"}
  S4{"Path is a page of the mount?"}
  S5[["Serve a meta page"]]
  S6[["Serve an action route"]]
  S7{"The part raised an error?"}
  S8[["Answer with a problem"]]
  E1(["E1: core.unavailable 503"])
  E2(["E2: passed through"])
  E3(["E3: core.not_found 404"])
  E4(["E4: ok"])
  E5(["E5: passed through"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S7
  S6 --> S7
  S7 -->|"no"| E4
  S7 -->|"yes"| S8
  S8 --> E5
  click S5 href "serve-a-meta-page.md"
  click S6 href "serve-an-action-route.md"
  click S8 href "answer-with-a-problem.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E3 err
  class E2,E5 neutral
  class S5,S6,S8 link
```

Links in the diagram: [Serve a meta page](serve-a-meta-page.md), [Serve an action route](serve-an-action-route.md), [Answer with a problem](answer-with-a-problem.md).

## Endings

| End | Result             | When                                                                   | The caller receives                                                      | Proved by                                                                                                                                                                                                                                              |
| --- | ------------------ | ---------------------------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.unavailable` | The request arrives after the mount started to close.                  | 503 problem: "The API is shutting down.", with `Retry-After: 1`.         | [extras-mount.test.ts](../../test/extras-mount.test.ts): "close waits for requests in flight and refuses new ones"                                                                                                                                     |
| E2  | `passed through`   | The session's API version has no mount and its lookup raises an error. | The problem document of that error, with the status of its kind.         | `packages/transport-rest/src/create-rest-handler.ts:158-163`                                                                                                                                                                                           |
| E3  | `core.not_found`   | No route and no page of the mount matches the method and path.         | 404 problem: "There is no route for this path."                          | [requests-transport.test.ts](../../test/requests-transport.test.ts): "unknown paths and subscriptions"                                                                                                                                                 |
| E4  | `ok`               | The page or the action route answers.                                  | The answer of that page or route; its status is on the page of the part. | [extras-mount.test.ts](../../test/extras-mount.test.ts): "registers one handler under the base path and honours static options"; [requests-transport.test.ts](../../test/requests-transport.test.ts): "HEAD answers the headers of GET without a body" |
| E5  | `passed through`   | The page or the action route raises an error.                          | The problem document of that error, with the status of its kind.         | [problems.test.ts](../../test/problems.test.ts): "an unexpected failure is internal and its cause stays out of the body"                                                                                                                               |

<!-- src: packages/transport-rest/src/in-flight-handler.ts:18-26, packages/transport-rest/src/create-rest-handler.ts:158-162, packages/transport-rest/src/create-rest-handler.ts:173-200, packages/transport-rest/test/extras-mount.test.ts:149, packages/transport-rest/test/requests-transport.test.ts:121, packages/transport-rest/test/requests-transport.test.ts:132, packages/transport-rest/test/problems.test.ts:100 -->

## Steps

- **S1** Each mount counts its requests in flight. Once `close` starts, a new request gets the shutdown refusal with a wait of 1 second.
- **S2** The mount of the session's API version holds its route table, problem pages and OpenAPI document. A failed lookup goes to the problem answer.
- **S3** A `HEAD` request is looked up as `GET`. A host-root path (a `rest.path` hint that starts with `/`) matches the absolute routes only; it has no pages.
- **S4** `GET /docs`, `GET /openapi.json` and `GET /problems/<code>` are pages of the mount, checked before the routes. A code that is not valid percent-encoding is no page.
- **S7** Any error a part raises, or any other thrown value, goes to the problem answer; a thrown value that is no keelwerk error becomes `core.internal`.

<!-- src: packages/transport-rest/src/in-flight-handler.ts:14-33, packages/transport-rest/src/create-rest-handler.ts:155-171, packages/transport-rest/src/locate-route.ts:20-58, packages/transport-rest/src/create-rest-handler.ts:198-200 -->

## Settings and limits

- Static option `basePath`: default `/api`; the path the host routes to this mount.
- At most 1 second is the wait named in the shutdown refusal.

<!-- src: packages/transport-rest/src/rest-static-options.ts:2-6, packages/transport-rest/src/in-flight-handler.ts:20 -->

## Where to go next

- [Serve a meta page](serve-a-meta-page.md): the problem pages, the OpenAPI document and the reference page.
- [Serve an action route](serve-an-action-route.md): a request that runs an action.
- [Answer with a problem](answer-with-a-problem.md): any error becomes a problem document.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
