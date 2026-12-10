# Read the changes of an entity

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller sends the state token of an earlier read and gets the ids created, changed and archived since, or a reset when keelwerk cannot tell.

<!-- src: packages/core/src/generated-actions/generated-changes.ts:12-83 -->

Reached from: [Read rows with a generated action](read-rows-with-a-generated-action.md), [Life of an action call](life-of-an-action-call.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

The state token comes from the `state` of a `get` or the `newState` of an earlier `changes`. A row the caller could never read is never reported.

## Diagram

```mermaid
flowchart TD
  START(["A caller invokes a generated changes"])
  S1{"since, max and partition well formed?"}
  S2{"since is a state token?"}
  S3{"Token belongs to this scope?"}
  S4{"Epoch, check and position hold?"}
  S5["Collect the changed streams"]
  S6["Judge each stream by the disclosure rule"]
  S7{"Evidence is enough?"}
  S8["Sort ids into created, changed, archived"]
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
  S6 --> S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 --> E6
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
| E1 | `core.validation` | The input is not an object, `since` is absent or not text, `max` is not an integer from 1 to the page maximum, or `partition` is not text. | 422 with an issue at the argument, such as "Required." at `since` ("changes needs a since."). | `packages/core/src/generated-actions/generated-changes.ts:23-27`, `packages/core/src/generated-actions/arguments-of.ts:6-7` |
| E2 | `core.malformed_request` | `since` is not a state token. | 400: "The state token is malformed." | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "a token of another scope is core.token_scope_mismatch; another principal resets" |
| E3 | `core.token_scope_mismatch` | The token was issued for another scope, such as another tenant. | 422: "The token belongs to another scope." | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "a token of another scope is core.token_scope_mismatch; another principal resets" |
| E4 | `ok` | The token is of another epoch, or its check no longer holds, or its position lies past the head. | 200 with `cannotCalculateChanges: true`, a `reason` of `epoch`, `check` or `position`, and a fresh `newState`. | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "a token of another epoch resets"; [read-since-token.test.ts](../../packages/core/src/generated-actions/read-since-token.test.ts): "a token whose position was altered resets like a forged one, for the changes of an entity" |
| E5 | `ok` | The evidence does not suffice to tell what the caller could read at the token's position. | 200 with `cannotCalculateChanges: true`, `reason` `uncertain` and a fresh `newState`. | `packages/core/src/generated-actions/generated-changes.ts:60-61` |
| E6 | `ok` | The changes are worked out. | 200 with `oldState`, `newState`, `hasMoreChanges`, and the lists `created`, `changed` and `archived`. | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "changes since the state of a get, queryChanges since a queryState"; [disclosure-rule.test.ts](../../packages/testing/test/kernel/disclosure-rule.test.ts): "changes reports exactly what a model of the full history says the reader could see" |

<!-- src: packages/core/src/generated-actions/arguments-of.ts:4-10, packages/core/src/generated-actions/generated-changes.ts:22-29, packages/core/src/generated-actions/read-size.ts:4-11, packages/core/src/generated-actions/read-string.ts:4-8, packages/core/src/tokens/decode-state-token.ts:8-18, packages/core/src/tokens/assert-token-scope.ts:7-13, packages/core/src/generated-actions/read-since-token.ts:22-37, packages/core/src/generated-actions/generated-changes.ts:39-41, packages/core/src/generated-actions/generated-changes.ts:60-61, packages/core/src/generated-actions/generated-changes.ts:69-82, packages/testing/test/kernel/generated-actions.test.ts:148, packages/testing/test/kernel/generated-actions.test.ts:278, packages/core/src/generated-actions/read-since-token.test.ts:19, packages/testing/test/kernel/generated-actions.test.ts:106, packages/testing/test/kernel/disclosure-rule.test.ts:85, packages/core/src/tokens/decode-state-token.ts:10-17, packages/core/src/tokens/assert-token-scope.ts:9-13, packages/core/src/generated-actions/read-since-token.ts:30-35 -->

## Steps

- **S1** `max` defaults to the entity page maximum. `partition` narrows the changes to one partition of the entity's streams.
- **S2** The token is read in its text form; any other text is refused before the store is asked.
- **S3** The token carries the scope it was issued for.
- **S4** A token holds when its epoch is the scope's epoch, its sealed check matches (same rules, roles, memberships, principal and partition) and its position is not past the head. A token of the first format never holds.
- **S5** Streams of the entity with an event after the token's position are collected up to the head, at most `max` of them. Reads go in batches, and a change record of a state entity counts.
- **S6** A stream the caller can read at this read is judged by its current row. For every other stream not created since the token, the row at the token's position is rebuilt from its events and judged by the same read plan.
- **S7** The judgement is uncertain when a row cannot be rebuilt, or a relation the read plan follows had events after the token.
- **S8** A readable stream created since the token is `created`, any other readable stream is `changed`, and a stream readable at the token position but not at this read is `archived`. With more than `max` streams, `hasMoreChanges` is true and `newState` stops at the last event read.

<!-- src: packages/core/src/generated-actions/generated-changes.ts:28-29, packages/core/src/tokens/decode-state-token.ts:8-18, packages/core/src/tokens/assert-token-scope.ts:7-13, packages/core/src/generated-actions/read-since-token.ts:29-36, packages/core/src/tokens/token-check-holds.ts:7-11, packages/core/src/generated-actions/collect-changed-streams.ts:5-57, packages/core/src/generated-actions/disclosure-rule.ts:57-83, packages/core/src/generated-actions/readable-before.ts:109-182, packages/core/src/generated-actions/generated-changes.ts:62-82 -->

## Settings and limits

- `max`: input member, integer `1` to `500`, default `500`; the most changed streams one answer reports. `500` is the entity page maximum.
- `epoch`: the scope's epoch, `0` by default; a token of another epoch resets.
- At most `500` events are read in one batch while the streams are collected.

<!-- src: packages/core/src/generated-actions/generated-changes.ts:28, packages/core/src/registry/entity-page.ts:21-27, packages/core/src/generated-actions/read-since-token.ts:29-30, packages/core/src/generated-actions/collect-changed-streams.ts:5 -->

## Where to go next

- [Read rows with a generated action](read-rows-with-a-generated-action.md): the generated reads of an entity.
- [Read the changes of a query](read-the-changes-of-a-query.md): the same, for the rows of one filtered and sorted query.
- [Read rows by id with a generated get](read-rows-by-id-with-a-generated-get.md): the `state` token comes from a `get`.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
