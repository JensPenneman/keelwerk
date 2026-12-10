# Rebuild a scope

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller of the runtime control rebuilds a backend or a tenant: its chain entities are folded again from their event streams and every effect still requested is enqueued again.

<!-- src: packages/core/src/runtime/rebuild-scope.ts:12-18, packages/core/src/runtime/runtime-control.ts:29, packages/core/src/runtime/create-runtime-control.ts:44-45 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller calls control.rebuild"])
  S1{"Id is the deployment id?"}
  S2{"Id resolves to a backend or tenant?"}
  S3{"App of the scope is served?"}
  S4["Fold the chain entities from their streams"]
  S5["Enqueue the unsettled effects again"]
  S6["Log the rebuild"]
  E1(["E1: core.unsupported 422"])
  E2(["E2: core.not_found 404"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 --> S6
  S6 --> E4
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
| E1 | `core.unsupported` | The scope id is the deployment id, which names the control store. | 422 with code `core.unsupported`: "The control store is not rebuilt in this release; rebuild a backend or a tenant." | [rebuild-from-chain.test.ts](../../packages/testing/test/kernel/rebuild-from-chain.test.ts): "the deployment id is unsupported and an unknown id not_found" |
| E2 | `core.not_found` | The id names no backend or tenant the directory places. | 404 with code `core.not_found`: "The scope" and its id "does not resolve." | [rebuild-from-chain.test.ts](../../packages/testing/test/kernel/rebuild-from-chain.test.ts): "the deployment id is unsupported and an unknown id not_found" |
| E3 | `core.unavailable` | The app of the scope is not served by this process. | 503 with code `core.unavailable`: "The app" and its id "is not served by this process." | `packages/core/src/runtime/rebuild-scope.ts:35-38` |
| E4 | `ok` | The chain is folded and the effects are enqueued. | No HTTP answer. A `RebuildReport`: `scopeId`, `entities` in rebuild order with `core.effect` last, and `enqueued`. | [rebuild-from-chain.test.ts](../../packages/testing/test/kernel/rebuild-from-chain.test.ts): "rows purged from the chain entity tables come back as they were, core.effect last, and the head does not move"; "an effect left requested without a job is enqueued once: a second rebuild before the drain enqueues none" |

<!-- src: packages/core/src/runtime/rebuild-scope.ts:28-32, packages/core/src/runtime/rebuild-scope.ts:33-34, packages/core/src/runtime/rebuild-scope.ts:35-38, packages/core/src/runtime/rebuild-scope.ts:39-56, packages/core/src/runtime/rebuild-report.ts:3-9, packages/testing/test/kernel/rebuild-from-chain.test.ts:263, packages/testing/test/kernel/rebuild-from-chain.test.ts:52, packages/testing/test/kernel/rebuild-from-chain.test.ts:243, packages/core/src/runtime/rebuild-scope.ts:35-38 -->

## Steps

- **S1** The deployment id is refused before any lookup.
- **S2** `anchorScopes` looks the id up as the deployment, then as a backend, then as a tenant, and finds the placement that holds it. A lookup that fails reads as no scope.
- **S3** The app is the one named by the scope's namespace; it must be among the apps this process serves.
- **S4** `rebuildFromChain` folds the chain entities of the scope from their streams on the placement's adapter. A second rebuild changes nothing.
- **S5** `reenqueueUnsettledEffects` enqueues every effect left requested again, asking the quota cache before each one.
- **S6** One info log names the scope, the entities and the jobs enqueued.

<!-- src: packages/core/src/runtime/rebuild-scope.ts:28-32, packages/core/src/runtime/anchor-scopes.ts:15-45, packages/core/src/runtime/rebuild-scope.ts:35-38, packages/core/src/runtime/rebuild-scope.ts:39-45, packages/core/src/runtime/rebuild-scope.ts:46-54, packages/core/src/runtime/rebuild-scope.ts:55 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/runtime/rebuild-scope.ts:19-57 -->

## Where to go next

- [Find departed scopes](find-departed-scopes.md): the scopes the restore check leaves alone.
- [Resolve a relation reach](resolve-a-relation-reach.md): the ids a rule with a relation reaches.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
