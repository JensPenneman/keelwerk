# Resolve a relation reach

<!-- page: template=flow-page/1 head=a1eff492 -->

A rule that names a relation to other rows is exported to a client with the ids of the rows it reaches, up to a cap.

<!-- src: packages/core/src/runtime/relation-reach.ts:29-34, packages/core/src/runtime/answer-me.ts:28-34, packages/core/src/runtime/reach-cap.ts:1-2 -->

Reached from: [Rebuild a scope](rebuild-a-scope.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["core.me meets a relation quantifier"])
  S1{"App holds the entity?"}
  S2{"Scope resolves to a store?"}
  S3["Read ids of the admitted rows"]
  S4{"Read ends without error?"}
  S5{"At most 1000 ids?"}
  E1(["E1: continues"])
  E2(["E2: continues"])
  START --> S1
  S1 -->|"no"| E2
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E2
  S5 -->|"yes"| E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The read succeeds and holds at most 1000 ids. | No HTTP answer. The ids as strings; `core.me` writes the rule with them. | [relation-reach.test.ts](../../packages/core/src/runtime/relation-reach.test.ts): "answers the ids of the rows it admits"; [answer-me.test.ts](../../packages/core/src/runtime/answer-me.test.ts): "a quantifier is written as the ids the relation reaches" |
| E2 | `continues` | The entity or scope is unknown, the read fails, or more than 1000 ids match. | No HTTP answer. `undefined`; `core.me` exports the rule as `serverOnly`. | [relation-reach.test.ts](../../packages/core/src/runtime/relation-reach.test.ts): "answers undefined above the cap, for an unknown entity and for an unreadable set"; [answer-me.test.ts](../../packages/core/src/runtime/answer-me.test.ts): "a set the reach leaves open, or no reach at all, is serverOnly" |

<!-- src: packages/core/src/runtime/relation-reach.ts:40-61, packages/core/src/runtime/answer-me.ts:47-85, packages/core/src/runtime/relation-reach.test.ts:38, packages/core/src/runtime/relation-reach.test.ts:43, packages/core/src/runtime/answer-me.test.ts:23, packages/core/src/runtime/answer-me.test.ts:35 -->

## Steps

- **S1** The entity is looked up in the registry of the app. An entity the app does not hold has no reach.
- **S2** The deployment scope uses the control store. A backend or tenant scope uses the directory record and its placement; a missing record or placement has no reach.
- **S3** One read-only unit of the session's scope finds the rows that meet the quantifier and selects only `id`. It asks for 1001 rows, one above the cap.
- **S4** Any error of the read is caught and answers `undefined`.
- **S5** More than the cap of ids answers `undefined`, so a large set is never listed.

<!-- src: packages/core/src/runtime/relation-reach.ts:41-42, packages/core/src/runtime/relation-reach.ts:8-21, packages/core/src/runtime/relation-reach.ts:46-56, packages/core/src/runtime/relation-reach.ts:58-59, packages/core/src/runtime/relation-reach.ts:57 -->

## Settings and limits

- At most `1000` ids for one relation quantifier; a larger set is exported `serverOnly`.

<!-- src: packages/core/src/runtime/reach-cap.ts:1-2, packages/core/src/runtime/relation-reach.ts:53 -->

## Where to go next

- [Find departed scopes](find-departed-scopes.md): the scopes the restore check leaves alone.
- [Rebuild a scope](rebuild-a-scope.md): rebuild the chain entities of one scope.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
