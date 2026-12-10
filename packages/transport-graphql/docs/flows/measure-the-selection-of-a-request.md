# Measure the selection of a request

<!-- page: template=flow-page/1 head=a1eff492 -->

The transport measures the whole request as one selection and refuses it over a limit, before any resolver reads a row.

<!-- src: packages/transport-graphql/src/request/prepare-documents.ts:35-74, packages/core/src/surface/check-selection.ts:28-71 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Check the documents of a request](check-the-documents-of-a-request.md).

## Diagram

```mermaid
flowchart TD
  START(["The query texts of a request parse"])
  S1{"Are there at most 5000 tokens?"}
  S2{"Does an entity type repeat on a path?"}
  S3{"Is a path deeper than 12 levels?"}
  S4{"Are there at most 30 aliases?"}
  S5{"Are there at most 20 operations?"}
  S6{"Is the cost at most 1000?"}
  S7{"Does an id list fit its field?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.validation 422"])
  E5(["E5: core.validation 422"])
  E6(["E6: core.validation 422"])
  E7(["E7: core.validation 422"])
  E8(["E8: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"no"| E6
  S6 -->|"yes"| S7
  S7 -->|"no"| E7
  S7 -->|"yes"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E8 neutral
  class E1,E2,E3,E4,E5,E6,E7 err
```

## Endings

| End | Result            | When                                                                                 | The caller receives                                                                                             | Proved by                                                                                                                                                                                                                |
| --- | ----------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.validation` | A query text has more than 5000 tokens.                                              | 422: "The selection has <n> tokens; the token limit is 5000."                                                   | [limits.test.ts](../../test/limits.test.ts): "more than 5,000 tokens are refused"                                                                                                                                        |
| E2  | `core.validation` | An entity type appears twice on one path from the root.                              | 422 with an issue on the path: "The selection path <path> repeats the entity type <entity> (noRepeatedEntity)." | [limits.test.ts](../../test/limits.test.ts): "an entity type twice on a path is refused"                                                                                                                                 |
| E3  | `core.validation` | A path is deeper than 12 entity levels.                                              | 422 with an issue on the path: "The selection path <path> is <n> levels deep; the depth limit is 12."           | [limits.test.ts](../../test/limits.test.ts): "a path deeper than 12 entity levels is refused"                                                                                                                            |
| E4  | `core.validation` | The request has more than 30 aliases.                                                | 422: "The selection has <n> aliases; the alias limit is 30."                                                    | [limits.test.ts](../../test/limits.test.ts): "more than 30 aliases are refused"                                                                                                                                          |
| E5  | `core.validation` | The request has more than 20 operations, counted across a batch.                     | 422: "The selection has <n> operations; the operation limit is 20."                                             | [limits.test.ts](../../test/limits.test.ts): "more than 20 operations across a batch are refused"                                                                                                                        |
| E6  | `core.validation` | The cost is above 1000: 1 per selected field and 10 per connection page.             | 422: "The selection costs <n>; the cost limit is 1000 (1 per field, 10 per connection page)."                   | [limits.test.ts](../../test/limits.test.ts): "a cost above 1,000 is refused"; [limits-pages.test.ts](../../test/limits-pages.test.ts): "first: 500 under first: 500 is refused by the cost limit before any row is read" |
| E7  | `core.validation` | A list of ids sent to `nodes` or to a `...Get` field is longer than the field takes. | 422 with an issue at `<field>.ids`: "The field <field> takes at most <max> ids; the request sends <n>."         | [limits-pages.test.ts](../../test/limits-pages.test.ts): "more ids than the bound, in a variable or a literal, are refused with core.validation"                                                                         |
| E8  | `continues`       | Every limit holds.                                                                   | The call goes on to the validation of each document.                                                            | [limits.test.ts](../../test/limits.test.ts): "a document at the limits passes and runs"                                                                                                                                  |

<!-- src: packages/transport-graphql/src/request/prepare-documents.ts:56-61, packages/core/src/surface/check-selection.ts:14-22, packages/core/src/surface/check-selection.ts:39-49, packages/core/src/surface/check-selection.ts:50-57, packages/core/src/surface/check-selection.ts:58-69, packages/transport-graphql/src/request/prepare-documents.ts:9-18, packages/transport-graphql/test/limits.test.ts:63, packages/transport-graphql/test/limits.test.ts:34, packages/transport-graphql/test/limits.test.ts:41, packages/transport-graphql/test/limits.test.ts:51, packages/transport-graphql/test/limits.test.ts:56, packages/transport-graphql/test/limits.test.ts:68, packages/transport-graphql/test/limits-pages.test.ts:31, packages/transport-graphql/test/limits-pages.test.ts:63, packages/transport-graphql/test/limits.test.ts:91 -->

## Steps

- **S1** The parser stops at the token limit; a text over it is refused with the token message and no other check runs.
- **S2** The checks run in this order: repeated entity, depth, aliases, operations, tokens, cost, then id lists. Each limit is a maximum, so a value equal to it passes.
- **S3** A fragment cycle is skipped when it is measured, because a spread already on the path is not walked again; an exponential fragment stops at the cost limit; the walk has a step budget of 50 times the cost limit plus 50, and the lists of introspection weigh by their size.
- **S4** A page of a connection costs 10; a page selected below other pages costs its own cost times the page size of every page above it, and the multiplier is capped at 1000000000.
- **S5** Each id sent to `nodes` or a `...Get` field is one read, so the cost limit alone would not bound the reads; the id lists are checked on their own.

<!-- src: packages/transport-graphql/src/request/prepare-documents.ts:23-33, packages/core/src/surface/check-selection.ts:28-34, packages/transport-graphql/src/limits/measure-selection.ts:42, packages/transport-graphql/src/limits/measure-selection.ts:97-99, packages/transport-graphql/test/measure-selection.test.ts:88, packages/transport-graphql/test/measure-selection.test.ts:65, packages/transport-graphql/test/limits.test.ts:81 -->

## Settings and limits

- At most 5000 tokens, 12 levels of depth, 30 aliases, 20 operations and a cost of 1000, with no entity type twice on a path; the defaults every request is measured against.
- At most 100 ids in `nodes`; a `...Get` field takes at most the page maximum of its entity.

<!-- src: packages/core/src/surface/default-selection-limits.ts:4-11, packages/transport-graphql/src/schema/nodes-bound-of.ts:2, packages/transport-graphql/test/limits-pages.test.ts:81 -->

## Where to go next

- [Check the documents of a request](check-the-documents-of-a-request.md): the flow this measure belongs to.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
