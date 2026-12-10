# Encode an answer

<!-- page: template=flow-page/1 head=a1eff492 -->

A successful outcome of an action becomes a response: headers, a status and a body.

<!-- src: packages/transport-rest/src/encode-response.ts:124-240 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Serve an action route](serve-an-action-route.md).

## Diagram

```mermaid
flowchart TD
  START(["An invoked action succeeded"])
  S1["Set the answer headers"]
  S2{"Command accepted with a receipt?"}
  S3{"Hint other than json?"}
  S4[["Answer with a response hint"]]
  S5{"Row action of an entity?"}
  S6[["Answer with a row"]]
  S7{"Output is void or empty?"}
  S8["Send the output as JSON"]
  E1(["E1: ok, accepted 202"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok 204"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| S4
  S4 --> E2
  S3 -->|"no"| S5
  S5 -->|"yes"| S6
  S6 --> E3
  S5 -->|"no"| S7
  S7 -->|"yes"| E4
  S7 -->|"no"| S8
  S8 --> E5
  click S4 href "answer-with-a-response-hint.md"
  click S6 href "answer-with-a-row.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4,E5 ok
  class S4,S6 link
```

Links in the diagram: [Answer with a response hint](answer-with-a-response-hint.md), [Answer with a row](answer-with-a-row.md).

## Endings

| End | Result         | When                                                                      | The caller receives                                                                     | Proved by                                                                                                                                          |
| --- | -------------- | ------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok, accepted` | A command was accepted as asynchronous and has a receipt.                 | 202 with the receipt; `Location` points at the receipt when its scope is the session's. | [requests-commands.test.ts](../../test/requests-commands.test.ts): "an accepted command answers 202 with Location and the receipt"                 |
| E2  | `ok`           | The action has a response hint other than `json`.                         | The answer of the hint; its status is on the page of the part.                          | [extras-responses.test.ts](../../test/extras-responses.test.ts): "raw, redirect and empty hints"                                                   |
| E3  | `ok`           | The action is a single get, a create, an update, an archive or a restore. | The answer of the row; its status is on the page of the part.                           | [requests-queries.test.ts](../../test/requests-queries.test.ts): "a single get answers the row with its ETag, and 304 on a matching If-None-Match" |
| E4  | `ok`           | The output is void, or the wire form of the output is empty.              | 204 with no body; the cookie hint still applies.                                        | [requests-commands.test.ts](../../test/requests-commands.test.ts): "a command with void output answers 204 and lists its effects"                  |
| E5  | `ok`           | Any other output.                                                         | 200 with the output as JSON; a paged `GET` adds a `Link` header with `next` and `prev`. | [extras-responses.test.ts](../../test/extras-responses.test.ts): "a deprecated paged query keeps both its next and its deprecation Link"           |

<!-- src: packages/transport-rest/src/encode-response.ts:194-240, packages/transport-rest/src/encode-response.ts:124-186, packages/transport-rest/test/requests-commands.test.ts:94, packages/transport-rest/test/extras-responses.test.ts:7, packages/transport-rest/test/requests-queries.test.ts:97, packages/transport-rest/test/requests-commands.test.ts:80, packages/transport-rest/test/extras-responses.test.ts:116 -->

## Steps

- **S1** Every answer carries `X-Request-Id` and `Keelwerk-Version`. A command adds `Keelwerk-Command-Id`; effects add `Keelwerk-Effects`; a replay adds `Idempotent-Replayed: true`. An action marked deprecated adds `Deprecation` from its `at` day, `Sunset` from its sunset day, and a `Link` with `rel="deprecation"` that points at the reference page. Nothing shows before the `at` day.
- **S2** With `Prefer: respond-async` on a command that can run either way, the answer adds `Preference-Applied: respond-async`.
- **S3** A hint other than `json` applies the cookie hint first. A `json` hint falls through to the body.
- **S8** Rows of a list are encoded with every member optional. A cookie hint sets one `Set-Cookie` per name and removes the value from the body.

<!-- src: packages/transport-rest/src/encode-response.ts:194-240, packages/transport-rest/src/deprecation-headers.ts:11-29, packages/transport-rest/src/encode-response.ts:110-122, packages/transport-rest/src/encode-response.ts:137-142 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-rest/src/encode-response.ts:194-240 -->

## Where to go next

- [Answer with a response hint](answer-with-a-response-hint.md): empty, redirect, raw and download answers.
- [Answer with a row](answer-with-a-row.md): the row of an entity with its version tag.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
