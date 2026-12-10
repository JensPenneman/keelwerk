# Check a selection

<!-- page: template=flow-page/1 head=a1eff492 -->

A transport that reads a request's selection (the fields the caller asks for) measures it and gets the first refusal, or no refusal when every limit holds.

<!-- src: packages/core/src/surface/check-selection.ts:28-38, packages/transport-graphql/src/request/prepare-documents.ts:58, packages/transport-graphql/src/request/prepare-documents.ts:73 -->

Reached from: [@keelwerk/core](../../packages/core/README.md); the GraphQL transport calls it in [prepare-documents.ts](../../packages/transport-graphql/src/request/prepare-documents.ts).

## Diagram

```mermaid
flowchart TD
  START(["A transport checks a selection"])
  S1{"Repeat check switched on?"}
  S2{"A path repeats an entity type?"}
  S3{"A path deeper than the depth limit?"}
  S4{"More aliases than the limit?"}
  S5{"More operations than the limit?"}
  S6{"More tokens than the limit?"}
  S7{"Cost above the cost limit?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.validation 422"])
  E5(["E5: core.validation 422"])
  E6(["E6: core.validation 422"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 -->|"yes"| E5
  S6 -->|"no"| S7
  S7 -->|"yes"| E6
  S7 -->|"no"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | `noRepeatedEntity` is on and one path holds the same entity type twice. | 422 with one issue whose path is that path: "The selection path ... repeats the entity type ... (noRepeatedEntity)." | [check-selection.test.ts](../../packages/core/src/surface/check-selection.test.ts): "refuses a path that repeats an entity type, naming the path" |
| E2 | `core.validation` | A path holds more entity levels than `depth`. | 422 with one issue on that path: "... levels deep; the depth limit is 12." | [check-selection.test.ts](../../packages/core/src/surface/check-selection.test.ts): "refuses a path deeper than the depth limit" |
| E3 | `core.validation` | The selection holds more aliases than `aliases`. | 422 with one issue on an empty path: "The selection has 31 aliases; the alias limit is 30." | [check-selection.test.ts](../../packages/core/src/surface/check-selection.test.ts): "refuses more aliases than the limit" |
| E4 | `core.validation` | The selection holds more operations than `operations`. | 422 with an empty path: "The selection has 21 operations; the operation limit is 20." | [check-selection.test.ts](../../packages/core/src/surface/check-selection.test.ts): "refuses more operations than the limit" |
| E5 | `core.validation` | The selection holds more tokens than `tokens`. | 422 with an empty path: "The selection has 5001 tokens; the token limit is 5000." | [check-selection.test.ts](../../packages/core/src/surface/check-selection.test.ts): "refuses more tokens than the limit" |
| E6 | `core.validation` | The cost, one per selected field and ten per connection page, is above `cost`. | 422 with an empty path: "The selection costs 1001; the cost limit is 1000 (1 per field, 10 per connection page)." | [check-selection.test.ts](../../packages/core/src/surface/check-selection.test.ts): "costs 1 per field and 10 per connection page" |
| E7 | `continues` | Every limit holds; a value equal to its limit passes. | No refusal: the function returns `null` and the transport goes on with the request. | [check-selection.test.ts](../../packages/core/src/surface/check-selection.test.ts): "passes the empty selection"; [check-selection.test.ts](../../packages/core/src/surface/check-selection.test.ts): "allows siblings of one entity type at one level" |

<!-- src: packages/core/src/surface/check-selection.ts:39-47, packages/core/src/surface/check-selection.ts:50-57, packages/core/src/surface/check-selection.ts:14-22, packages/core/src/surface/check-selection.ts:58-62, packages/core/src/surface/check-selection.ts:63-70, packages/core/src/surface/check-selection.ts:10-12, packages/core/src/surface/check-selection.test.ts:35, packages/core/src/surface/check-selection.test.ts:39, packages/core/src/surface/check-selection.test.ts:49, packages/core/src/surface/check-selection.test.ts:66, packages/core/src/surface/check-selection.test.ts:78, packages/core/src/surface/check-selection.test.ts:85, packages/core/src/surface/check-selection.test.ts:92, packages/core/src/surface/check-selection.test.ts:99 -->

## Steps

- **S1** The transport passes a measure (paths, alias count, operation count, token count, connection pages) and the limits. With `noRepeatedEntity` off, the repeat check is skipped.
- **S2** A path is the entity references from the root to one selected field. The same reference twice on one path is refused. Siblings of one type are allowed.
- **S3** Every path is compared with `depth`. The issue path is the entity references followed by the field.
- **S4** The alias count is compared with `aliases`.
- **S5** The operation count is compared with `operations`.
- **S6** The token count of the selection part is compared with `tokens`.
- **S7** The cost is the number of paths plus 10 for each connection page. The first refusal ends the check: the order is repeat, depth, aliases, operations, tokens, cost.

The check returns the error; it throws nothing, and the transport decides what to do with it.

<!-- src: packages/core/src/surface/check-selection.ts:28-38, packages/core/src/surface/check-selection.ts:6-8, packages/core/src/surface/check-selection.ts:24-26, packages/core/src/surface/selection-measure.ts:1-20, packages/core/src/surface/check-selection.test.ts:108 -->

## Settings and limits

- `noRepeatedEntity`: boolean, default `true`; no entity type twice on one path.
- `depth`: number, default `12`; most entity levels on one path.
- `aliases`: number, default `30`; most aliases in a request.
- `operations`: number, default `20`; most operations in a request.
- `tokens`: number, default `5000`; most tokens in the selection part. `cost`: number, default `1000`; 1 per field, 10 per connection page.

`defaultSelectionLimits` holds these values and is frozen; a backend can configure its own limits.

<!-- src: packages/core/src/surface/default-selection-limits.ts:4-11, packages/core/src/surface/selection-limits.ts:1-16 -->

## Where to go next

- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
