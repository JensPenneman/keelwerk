# Read the history of a row

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller reads the versions of one row of a chain entity, oldest first, with the fields they may see, before and after each change.

<!-- src: packages/core/src/generated-actions/generated-history.ts:52-115 -->

Reached from: [Read rows with a generated action](read-rows-with-a-generated-action.md), [Life of an action call](life-of-an-action-call.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

An entity has a `history` action only when its definition opts in. The row must be one the caller may read now.

## Diagram

```mermaid
flowchart TD
  START(["A caller invokes a generated history"])
  S1{"Input is an object with an id?"}
  S2{"Entity keeps a chain history?"}
  S3{"Id has the form of a row id?"}
  S4["Find the row under the read plan"]
  S5{"Row found?"}
  S6{"limit and fromVersion well formed?"}
  S7["Read and open the events of the row"]
  S8["Keep the versions asked for"]
  S9["Show the fields the caller may see"]
  E1(["E1: core.validation 422"])
  E2(["E2: core.unsupported 422"])
  E3(["E3: core.not_found 404"])
  E4(["E4: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E1
  S6 -->|"yes"| S7
  S7 --> S8
  S8 --> S9
  S9 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | The input is not an object, `id` is absent or not text, or `limit` or `fromVersion` is not an integer from 1 to its bound. | 422 with an issue at the argument, such as "Required." at `id` ("history needs an id."). | `packages/core/src/generated-actions/generated-history.ts:64-67`, `packages/core/src/generated-actions/read-size.ts:4-11` |
| E2 | `core.unsupported` | The entity does not keep a chain history. | 422: "<ref> is not a chain entity: it keeps no versions." | `packages/core/src/generated-actions/generated-history.ts:69-71` |
| E3 | `core.not_found` | The id is not a row id, or no row with that id is readable by the caller. | 404: "<ref> <id> does not exist". | `packages/core/src/generated-actions/generated-history.ts:72`, `packages/core/src/generated-actions/generated-history.ts:81` |
| E4 | `ok` | The row is readable and its events are read. | 200 with `entries`, a list of `version`, `at`, `event`, `actor` and `changes`. | [generated-actions.test.ts](../../packages/testing/test/kernel/generated-actions.test.ts): "get as of an instant and history"; [erasure-live.test.ts](../../packages/testing/test/kernel/erasure-live.test.ts): "the owner row ends with removed erased, the other row is told as changed and history is redacted" |

<!-- src: packages/core/src/generated-actions/arguments-of.ts:4-10, packages/core/src/generated-actions/generated-history.ts:63-68, packages/core/src/generated-actions/generated-history.ts:101-102, packages/core/src/generated-actions/read-size.ts:4-11, packages/core/src/generated-actions/generated-history.ts:69-71, packages/core/src/generated-actions/generated-history.ts:72, packages/core/src/generated-actions/generated-history.ts:81, packages/core/src/generated-actions/generated-history.ts:103-114, packages/testing/test/kernel/generated-actions.test.ts:180, packages/testing/test/kernel/erasure-live.test.ts:117, packages/core/src/generated-actions/generated-history.ts:114 -->

## Steps

- **S1** The input schema of the action already types `id` as text, `asOf` as an instant and `fromVersion` and `limit` as integers; the checks in the code run after it.
- **S2** Only an entity with the history mode `chain` keeps versions to list.
- **S3** An id that is no UUID names no row, and is answered as not found without asking the store.
- **S4** The row is looked up with the caller's read plan. Archived rows and erased rows are included, so the history of an archived or erased row stays readable.
- **S5** A row the read plan hides is not found, so history shows no row that `get` does not.
- **S6** `limit` defaults to the entity page maximum and may not pass it. `fromVersion` defaults to `1`.
- **S7** The stored events of the row's stream are read and opened. A value of an erased row whose key is gone reads `{ redacted: true }`.
- **S8** The entries start at `fromVersion`, stop at the instant `asOf` when given, and number at most `limit`. A longer history is read by continuing from the last version plus one.
- **S9** An entry shows the fields the event wrote, each with its `before` image and, when written, its `after` value. Hidden, sealed, state-only and verifier fields, and fields the read plan hides, are left out of every version.

<!-- src: packages/core/src/registry/generated-action-schemas.ts:49-58, packages/core/src/generated-actions/generated-history.ts:69-71, packages/core/src/generated-actions/is-row-id.ts:1-6, packages/core/src/generated-actions/generated-history.ts:72-80, packages/core/src/generated-actions/generated-history.ts:73-81, packages/core/src/generated-actions/generated-history.ts:101-102, packages/core/src/generated-actions/generated-history.ts:78-87, packages/core/src/generated-actions/generated-history.ts:23-50, packages/core/src/generated-actions/generated-history.ts:88-113 -->

## Settings and limits

- `limit`: input member, integer `1` to `500`, default `500`; the most entries in one answer. `500` is the entity page maximum.
- `fromVersion`: input member, integer from `1`, default `1`; the first version listed.
- `history`: entity option, `true` to add the action, default off.

<!-- src: packages/core/src/generated-actions/generated-history.ts:101-102, packages/core/src/registry/entity-page.ts:21-27, packages/core/src/registry/generated-actions-of.ts:50 -->

## Where to go next

- [Read rows with a generated action](read-rows-with-a-generated-action.md): the generated reads of an entity.
- [Read rows by id with a generated get](read-rows-by-id-with-a-generated-get.md): `get` as of an instant reads one version of a row.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
