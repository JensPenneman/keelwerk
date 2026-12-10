# Emit an OpenAPI document

<!-- page: template=flow-page/1 head=a1eff492 -->

A call to `emitOpenapi` turns a surface into one OpenAPI document, the same bytes for the same surface.

<!-- src: packages/transport-rest/src/openapi/emit-openapi.ts:55-120, packages/transport-rest/src/openapi/openapi-artifact.ts:7-14 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Mount the REST transport](mount-the-rest-transport.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller emits a document"])
  S1["Add the common and problem schemas"]
  S2["Add the schemas of each entity"]
  S3["Build the route table"]
  S4{"Each schema and operation id is new?"}
  S5{"Declared errors are listed by the surface?"}
  S6["Write paths, tags and components"]
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: ok"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 -->|"no"| E2
  S5 -->|"yes"| S6
  S6 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
```

## Endings

| End | Result              | When                                                   | The caller receives                                                                                                                           | Proved by                                                                                                                                                                                                                                                           |
| --- | ------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | A schema or operation id would be produced twice.      | `TypeError`: The emitter throws "... is produced twice; run checkRestSurface first".                                                          | none                                                                                                                                                                                                                                                                |
| E2  | `refused at set-up` | An action declares an error the surface does not list. | `TypeError`: The emitter throws: "the action <action> declares the error <code>, which the surface does not list".                            | [openapi-operations.test.ts](../../test/openapi-operations.test.ts): "an action that declares an error the surface does not list fails the emitter"                                                                                                                 |
| E3  | `ok`                | Every key is new.                                      | An OpenAPI document of the dialect the `openapi` option selects; `openapiArtifact` renders it as `generated/openapi/<app>/<apiVersion>.json`. | [openapi.test.ts](../../test/openapi.test.ts): "two runs are byte-identical, and the file follows the generated rules of 13.7"; [openapi.test.ts](../../test/openapi.test.ts): "the document validates under the OpenAPI parser, with and without security schemes" |

<!-- src: packages/transport-rest/src/openapi/responses-for.ts:168-178, packages/transport-rest/src/openapi/emit-openapi.ts:17-22, packages/transport-rest/src/openapi/emit-openapi.ts:100-119, packages/transport-rest/src/openapi/openapi-artifact.ts:8-13, packages/transport-rest/test/openapi-operations.test.ts:218, packages/transport-rest/test/openapi.test.ts:24, packages/transport-rest/test/openapi.test.ts:92 -->

## Steps

- **S1** The schemas `PageInfo`, `CommandReceipt` and one problem schema for each declared error code join the document. Each problem schema fixes `code`, `kind` and `retryable`.
- **S2** Each entity adds a read schema (with `$masked`), a create schema, a patch schema and a filter schema with operators, relations and `and`, `or`, `not`.
- **S3** Each route becomes an operation with the id of its action in camel case. It carries path, query and header parameters (`Idempotency-Key`, `If-Match`, `If-None-Match`, `Prefer`), a request body and its responses.
- **S4** Duplicates are found as keys are added, before the responses are built.
- **S5** Statuses 400, 401, 403, 422, 429, 500 and 503 are always listed, plus those of declared errors, 404 with an id, 412 with `If-Match` and 413 with a body.
- **S6** Security schemes come from the principal resolvers of the surface: bearer, cookie and API key. Keys are sorted and indented by two spaces, so the output is byte-identical for one surface.

<!-- src: packages/transport-rest/src/openapi/common-components.ts:11-95, packages/transport-rest/src/openapi/problem-schemas.ts:59-86, packages/transport-rest/src/openapi/entity-schemas.ts:11-30, packages/transport-rest/src/openapi/filter-schema.ts:47-75, packages/transport-rest/src/openapi/operation-for.ts:140-162, packages/transport-rest/src/openapi/responses-for.ts:163-201, packages/transport-rest/src/openapi/security-schemes.ts:4-31, packages/transport-rest/src/openapi/render-json.ts:16-18 -->

## Settings and limits

- Option `openapi`: `3.1` or `3.2`, default `3.1`; `3.2` adds `QUERY` operations.
- Option `basePath`: default `/api`; the document's server URL.

<!-- src: packages/transport-rest/src/openapi/emit-openapi.ts:56, packages/transport-rest/src/openapi/emit-openapi.ts:109, packages/transport-rest/src/build-route-table.ts:110 -->

## Where to go next

- [Serve a meta page](serve-a-meta-page.md): the mount serves the document at `openapi.json`.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
