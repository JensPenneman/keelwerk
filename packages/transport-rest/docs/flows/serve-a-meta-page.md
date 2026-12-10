# Serve a meta page

<!-- page: template=flow-page/1 head=a1eff492 -->

A GET to a page of the mount answers the page of one error code, the OpenAPI document or the API reference.

<!-- src: packages/transport-rest/src/create-rest-handler.ts:88-120, packages/transport-rest/src/locate-route.ts:41-55 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Serve a request](serve-a-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A GET reaches a page of the mount"])
  S1{"Which page?"}
  S2{"Surface lists the error code?"}
  S3{"Version has an OpenAPI document?"}
  S4{"Development or docs setting on?"}
  S5["Render the reference page"]
  E1(["E1: core.not_found 404"])
  E2(["E2: ok 200"])
  E3(["E3: core.not_found 404"])
  E4(["E4: ok 200"])
  E5(["E5: core.not_found 404"])
  E6(["E6: ok 200"])
  START --> S1
  S1 -->|"problems/code"| S2
  S1 -->|"openapi.json"| S3
  S1 -->|"docs"| S4
  S2 -->|"no"| E1
  S2 -->|"yes"| E2
  S3 -->|"no"| E3
  S3 -->|"yes"| E4
  S4 -->|"no"| E5
  S4 -->|"yes"| S5
  S5 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START neutral
  class E2,E4,E6 ok
  class E1,E3,E5 err
```

## Endings

| End | Result           | When                                                             | The caller receives                                                                                          | Proved by                                                                                                                                                                                                                                                             |
| --- | ---------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.not_found` | The surface lists no error with the code in the path.            | 404 problem: "There is no problem '<code>'."                                                                 | [problems.test.ts](../../test/problems.test.ts): "the type URI resolves to a page generated from the surface"                                                                                                                                                         |
| E2  | `ok`             | The surface lists the code.                                      | 200 `text/html` page: the kind, the message, the retry flag, the data and the actions that declare the code. | [problems.test.ts](../../test/problems.test.ts): "the type URI resolves to a page generated from the surface"                                                                                                                                                         |
| E3  | `core.not_found` | The mount of the API version holds no OpenAPI document.          | 404 problem: "This API has no OpenAPI document."                                                             | none                                                                                                                                                                                                                                                                  |
| E4  | `ok`             | The version has a document.                                      | 200 `application/json`: the document of the session's API version, with the request's host in `servers`.     | [extras-mount.test.ts](../../test/extras-mount.test.ts): "the reference page needs the docs setting; the OpenAPI document carries the request host"; [openapi.test.ts](../../test/openapi.test.ts): "the path is per app and API version, and equals the golden file" |
| E5  | `core.not_found` | The app is not in development and the `docs` setting is `false`. | 404 problem: "The API reference is not enabled."                                                             | [extras-mount.test.ts](../../test/extras-mount.test.ts): "the reference page needs the docs setting; the OpenAPI document carries the request host"                                                                                                                   |
| E6  | `ok`             | Development is on, or the `docs` setting is `true`.              | 200 `text/html` reference page that loads `openapi.json`.                                                    | [extras-mount.test.ts](../../test/extras-mount.test.ts): "the reference page needs the docs setting; the OpenAPI document carries the request host"                                                                                                                   |

<!-- src: packages/transport-rest/src/create-rest-handler.ts:98-119, packages/transport-rest/src/problem-pages.ts:42-52, packages/transport-rest/src/reference-page.ts:9-16, packages/transport-rest/test/problems.test.ts:145-153, packages/transport-rest/test/extras-mount.test.ts:183-198, packages/transport-rest/test/openapi.test.ts:41 -->

## Steps

- **S2** The page of a code is built once per surface from `surface.errors`. It lists the actions whose errors include the code, or says that no action declares it.
- **S3** The document is the file artifact `generated/openapi/<app>/<apiVersion>.json`, parsed once when the mount is built and cached for up to 64 combinations of path and origin.
- **S4** The reference page needs the `docs` setting of the caller's scope, unless the app runs in development.
- **S5** The page is rendered by Scalar; its source is `openapi.json` beside it.

<!-- src: packages/transport-rest/src/problem-pages.ts:5-31, packages/transport-rest/src/openapi-documents.ts:4-42, packages/transport-rest/src/create-rest-handler.ts:106-119, packages/transport-rest/src/reference-page.ts:10-15 -->

## Settings and limits

- `docs`: setting, boolean, default `false`; turns the reference page on outside development.
- At most 64 rendered OpenAPI documents are cached per mount.

<!-- src: packages/transport-rest/src/rest-transport.ts:15, packages/transport-rest/src/openapi-documents.ts:4 -->

## Where to go next

- [Emit an OpenAPI document](emit-an-openapi-document.md): how the document is built.
- [Serve a request](serve-a-request.md): the flow that reaches this page.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
