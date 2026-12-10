# Decode a request

<!-- page: template=flow-page/1 head=a1eff492 -->

A route turns the path, the query string, the body and the `If-Match` header of a request into the input of its action.

<!-- src: packages/transport-rest/src/decode-request.ts:12-138, packages/transport-rest/src/decode-query-string.ts:119-157 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Serve an action route](serve-an-action-route.md).

## Diagram

```mermaid
flowchart TD
  START(["A route needs its input"])
  S1{"Input mode?"}
  S2{"Path id decodes?"}
  S3{"Id has the entity prefix?"}
  S4{"Instance route?"}
  S5{"Query string is valid?"}
  S6{"Input is void?"}
  S7[["Read a JSON body"]]
  S8{"Method is GET or DELETE?"}
  S9{"Instance route again?"}
  S10{"Input is a JSON object?"}
  S11{"Body id equals the path id?"}
  S12{"Body ifVersion equals If-Match?"}
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.validation 422"])
  E5(["E5: core.validation 422"])
  E6(["E6: core.validation 422"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"get-one or history"| S2
  S1 -->|"instance"| S2
  S1 -->|"query-string"| S5
  S1 -->|"body"| S6
  S1 -->|"stream"| E7
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E7
  S4 -->|"yes"| S8
  S8 -->|"yes"| S5
  S8 -->|"no"| S7
  S5 -->|"no"| E3
  S5 -->|"yes"| S9
  S6 -->|"yes"| E7
  S6 -->|"no"| S7
  S7 --> S9
  S9 -->|"no"| E7
  S9 -->|"yes"| S10
  S10 -->|"no"| E4
  S10 -->|"yes"| S11
  S11 -->|"no"| E5
  S11 -->|"yes"| S12
  S12 -->|"no"| E6
  S12 -->|"yes"| E7
  click S7 href "read-a-json-body.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E1,E2,E3,E4,E5,E6 err
  class S7 link
```

Links in the diagram: [Read a JSON body](read-a-json-body.md).

## Endings

| End | Result                   | When                                                                                          | The caller receives                                                                      | Proved by                                                                                                                                                                                                                                                               |
| --- | ------------------------ | --------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.malformed_request` | The id in the path is not valid percent-encoding.                                             | 400: "The id in the path is not valid."                                                  | `packages/transport-rest/src/decode-request.ts:15-19`                                                                                                                                                                                                                   |
| E2  | `core.validation`        | The id in the path lacks the id prefix of the entity.                                         | 422: "The id in the path is not valid." with the issue "Expected an id with the prefix". | [requests-queries.test.ts](../../test/requests-queries.test.ts): "a wrong id prefix is validation, not not_found, and never reaches the invoker"                                                                                                                        |
| E3  | `core.validation`        | The query string holds an unknown name, a repeated single value or a value of the wrong type. | 422: "The query string is invalid." with one issue per name.                             | [requests-queries.test.ts](../../test/requests-queries.test.ts): "unknown or malformed query parameters are validation issues"                                                                                                                                          |
| E4  | `core.validation`        | An instance route gets a body that is not a JSON object.                                      | 422: "The body must be a JSON object."                                                   | `packages/transport-rest/src/decode-request.ts:78-82`                                                                                                                                                                                                                   |
| E5  | `core.validation`        | The `id` in the body differs from the id in the path.                                         | 422: "The id in the body differs from the id in the path." with an issue on `id`.        | `packages/transport-rest/src/decode-request.ts:84-88`                                                                                                                                                                                                                   |
| E6  | `core.validation`        | The `ifVersion` in the body differs from the version in `If-Match`.                           | 422: "The ifVersion in the body differs from If-Match." with an issue on `ifVersion`.    | [requests-commands.test.ts](../../test/requests-commands.test.ts): "If-Match becomes ifVersion, and a failed precondition is 412"                                                                                                                                       |
| E7  | `continues`              | The input is built.                                                                           | The call goes on: the route invokes its action with the input.                           | [requests-queries.test.ts](../../test/requests-queries.test.ts): "filter JSON and compact sort reach the invoker as the object form"; [requests-transport.test.ts](../../test/requests-transport.test.ts): "DELETE is decoded from the query string, whatever the body" |

<!-- src: packages/transport-rest/src/decode-request.ts:12-27, packages/transport-rest/src/decode-query-string.ts:153-155, packages/transport-rest/src/decode-request.ts:78-93, packages/transport-rest/src/decode-request.ts:109-138, packages/transport-rest/test/requests-queries.test.ts:77, packages/transport-rest/test/requests-queries.test.ts:68, packages/transport-rest/test/requests-commands.test.ts:17, packages/transport-rest/test/requests-queries.test.ts:11, packages/transport-rest/test/requests-transport.test.ts:59 -->

## Steps

- **S1** The mode of the route decides what is read: `get-one`, `history`, `query-string`, `instance`, `body` or `stream`. A stream route has no input here.
- **S2** The id comes from the path and is decoded as a URL component.
- **S3** The entity's id prefix is checked, so a wrong id never reaches the action.
- **S5** Each query name is checked against the route's input shape, plus `filter`, `sort` and `fields` where they apply. The name `keelwerk-version` is ignored. Lists may repeat; other names may not.
- **S6** An action with no input never reads its body, so it cannot answer 413.
- **S7** In body mode, a `get` action sent as a POST body can name its member list `fields`; the route renames it for the action.
- **S10** A body that is present must be a JSON object; an empty body counts as no body.
- **S12** The `If-Match` tag becomes `ifVersion`. An update puts every other member of the body under `patch`.

<!-- src: packages/transport-rest/src/decode-request.ts:109-138, packages/transport-rest/src/decode-query-string.ts:119-157, packages/transport-rest/src/decode-request.ts:72-102, packages/transport-rest/src/read-json-body.ts:13-37 -->

## Settings and limits

- `maxBodyBytes`: setting, integer `1024` and up, default `1048576`; the most bytes of a request body.

<!-- src: packages/transport-rest/src/rest-transport.ts:16 -->

## Where to go next

- [Read a JSON body](read-a-json-body.md): the body of an instance or body route.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
