# Read the changes of a query

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller sends the query state of an earlier page and gets the ids that left the query's results and the ids that joined it, each with its place.

<!-- src: packages/core/src/generated-actions/generated-query-changes.ts:17-115 -->

Reached from: [Read rows with a generated action](read-rows-with-a-generated-action.md), [Life of an action call](life-of-an-action-call.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

The query state comes from the `queryState` of a `query` page. The filter and the sort of this call are part of the check of the token, so a call with another filter or sort resets.

## Diagram

```mermaid
flowchart TD
  START(["A caller invokes a generated queryChanges"])
  S1{"Arguments well formed?"}
  S2{"sinceQueryState is a state token?"}
  S3{"Token belongs to this scope?"}
  S4{"Epoch, check and position hold?"}
  S5["Collect the changed streams"]
  S6{"At most maxChanges streams?"}
  S7["Judge each stream by the disclosure rule"]
  S8{"Evidence is enough?"}
  S9["Find the index of each added id"]
  S10{"Index found within the scan bound?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.malformed_request 400"])
  E3(["E3: core.token_scope_mismatch 422"])
  E4(["E4: ok 200"])
  E5(["E5: ok 200"])
  E6(["E6: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> S8
  S8 -->|"no"| E5
  S8 -->|"yes"| S9
  S9 --> S10
  S10 -->|"no"| E5
  S10 -->|"yes"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4,E5,E6 ok
  class E1,E2,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | The input is not an object, `sinceQueryState` is absent or not text, or the filter, the sort or `maxChanges` is malformed. | 422 with an issue at the argument, such as "Required." at `sinceQueryState` ("queryChanges needs a sinceQueryState."). | `packages/core/src/generated-actions/generated-query-changes.ts:28-31`, `packages/core/src/generated-actions/read-filter.ts:8-10` |
| E2 | `core.malformed_request` | `sinceQueryState` is not a state token. | 400: "The state token is malformed." | `packages/core/src/tokens/decode-state-token.ts:8-18` |
| E3 | `core.token_scope_mismatch` | The token was issued for another scope. | 422: "The token belongs to another scope." | `packages/core/src/generated-actions/read-since-token.ts:28` |
| E4 | `ok` | The token is of another epoch, or its check no longer holds, such as another filter or sort, or its position lies past the head. | 200 with `cannotCalculateChanges: true`, a `reason` of `epoch`, `check` or `position`, and a fresh `newQueryState`. | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "changes since the state of a get, queryChanges since a queryState" |
| E5 | `ok` | More than `maxChanges` streams changed, or the evidence does not suffice, or an added id lies beyond the scan bound. | 200 with `cannotCalculateChanges: true`, `reason` `tooManyChanges` or `uncertain`, and a fresh `newQueryState`. | `packages/core/src/generated-actions/generated-query-changes.ts:57-59`, `packages/core/src/generated-actions/generated-query-changes.ts:69-71`, `packages/core/src/generated-actions/generated-query-changes.ts:95-101` |
| E6 | `ok` | The changes are worked out. | 200 with `oldQueryState`, `newQueryState`, `removed` (ids) and `added` (each `id` with its `index`, in order of index). | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "changes since the state of a get, queryChanges since a queryState"; [personal-fields.test.ts](../../packages/testing/test/kernel/personal-fields.test.ts): "changes and queryChanges name ids and never carry a personal value or a tag" |

<!-- src: packages/core/src/generated-actions/arguments-of.ts:4-10, packages/core/src/generated-actions/generated-query-changes.ts:27-36, packages/core/src/generated-actions/read-sort.ts:31-44, packages/core/src/tokens/decode-state-token.ts:8-18, packages/core/src/tokens/assert-token-scope.ts:7-13, packages/core/src/generated-actions/read-since-token.ts:22-37, packages/core/src/generated-actions/generated-query-changes.ts:41-43, packages/core/src/generated-actions/generated-query-changes.ts:57-59, packages/core/src/generated-actions/generated-query-changes.ts:69-71, packages/core/src/generated-actions/generated-query-changes.ts:95-101, packages/core/src/generated-actions/generated-query-changes.ts:109-114, packages/testing/test/kernel/generated-actions.test.ts:106, packages/testing/test/kernel/personal-fields.test.ts:209, packages/core/src/generated-actions/read-since-token.ts:30-35, packages/core/src/generated-actions/generated-query-changes.ts:108-114 -->

## Steps

- **S1** The filter is the condition object of the wire. The sort is a list of `{ field, direction }` or field names with a leading `-`; only sortable fields, and the entity's default sort when absent. `maxChanges` defaults to the entity page maximum.
- **S2** The token is read in its text form; any other text is refused before the store is asked.
- **S3** The token carries the scope it was issued for.
- **S4** A token holds when its epoch is the scope's epoch, its sealed check matches (same rules, roles, memberships, principal, filter and sort) and its position is not past the head.
- **S5** Streams of the entity with an event after the token's position are collected up to the head.
- **S6** A call that finds more than `maxChanges` changed streams answers a reset at once.
- **S7** Every changed stream is judged twice: by the read plan with the filter now, and by the same selection at the token's position.
- **S8** The judgement is uncertain when a row cannot be rebuilt, or a relation the read plan follows had events after the token.
- **S9** A stream that matched then is `removed`. A stream that matches now is `added`, with its index in the current sort order. The adapter counts the rows before it; without that, pages are scanned.
- **S10** The scan stops after `10000` rows without finding the id.

<!-- src: packages/core/src/generated-actions/read-filter.ts:6-12, packages/core/src/generated-actions/read-sort.ts:27-44, packages/core/src/generated-actions/generated-query-changes.ts:35-37, packages/core/src/tokens/decode-state-token.ts:8-18, packages/core/src/tokens/assert-token-scope.ts:7-13, packages/core/src/generated-actions/read-since-token.ts:29-36, packages/core/src/generated-actions/collect-changed-streams.ts:20-57, packages/core/src/generated-actions/generated-query-changes.ts:57-59, packages/core/src/generated-actions/disclosure-rule.ts:57-83, packages/core/src/generated-actions/generated-query-changes.ts:60-108, packages/core/src/generated-actions/generated-query-changes.ts:14-15 -->

## Settings and limits

- `maxChanges`: input member, integer `1` to `500`, default `500`; the most changed streams one answer works out. `500` is the entity page maximum.
- At most `10000` rows are scanned to place one added id, when the adapter has no count of rows before it.
- `epoch`: the scope's epoch, `0` by default; a token of another epoch resets.

<!-- src: packages/core/src/generated-actions/generated-query-changes.ts:35-36, packages/core/src/registry/entity-page.ts:21-27, packages/core/src/generated-actions/generated-query-changes.ts:14-15, packages/core/src/generated-actions/generated-query-changes.ts:95, packages/core/src/generated-actions/read-since-token.ts:29-30 -->

## Where to go next

- [Read rows with a generated action](read-rows-with-a-generated-action.md): the generated reads of an entity.
- [Read a page with a generated query](read-a-page-with-a-generated-query.md): the `queryState` comes from a `query` page.
- [Read the changes of an entity](read-the-changes-of-an-entity.md): the same, for the whole entity.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
