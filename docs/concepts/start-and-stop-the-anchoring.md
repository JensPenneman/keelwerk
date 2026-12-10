# Start and stop the anchoring

<!-- page: template=flow-page/1 head=a1eff492 -->

At start the runtime catches up the scopes that moved after their newest anchor, then follows the change feeds of every namespace of this process. At stop it ends the following and anchors what still waits.

<!-- src: packages/core/src/anchors/start-anchoring.ts:31-125 -->

Reached from: [Start and stop the runtime](start-and-stop-the-runtime.md), [Stop the runtime](stop-the-runtime.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime starts the anchoring"])
  S1{"Any ledger sink?"}
  S2["Anchor the scopes that moved past their anchor"]
  S3{"What follows the start?"}
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  E3(["E3: gave up"])
  E4(["E4: stopped at shutdown"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"feeds followed"| E2
  S3 -->|"a feed fails"| E3
  S3 -->|"stop is called"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E4 ok
  class E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `nothing to do` | The deployment has no ledger sink. | No HTTP answer. A handle whose `stop` does nothing and whose sink status is empty. | `packages/core/src/anchors/start-anchoring.ts:43` |
| E2 | `done` | The catch-up has run and every namespace is followed. | No HTTP answer. A handle that follows the feeds and reports the status of each sink. A failure of the catch-up is logged and the start goes on. | `packages/core/src/anchors/start-anchoring.ts:93-95` |
| E3 | `gave up` | The change feed of one adapter fails while the process runs. | No HTTP answer. An error "the change feed of the anchor writer failed; anchors stop for it" is logged. Anchors for that adapter stop. | `packages/core/src/anchors/start-anchoring.ts:98-112` |
| E4 | `stopped at shutdown` | `stop` is called. | No HTTP answer. The feeds end, the scopes that moved are anchored, and every scope still waiting is flushed. A failure is logged. | `packages/core/src/anchors/start-anchoring.ts:115-124` |

<!-- src: packages/core/src/anchors/start-anchoring.ts:43, packages/core/src/anchors/start-anchoring.ts:93-95, packages/core/src/anchors/start-anchoring.ts:98-112, packages/core/src/anchors/start-anchoring.ts:113-124 -->

## Steps

- **S1** Without sinks nothing starts.
- **S2** The catch-up reads, in pages of 500, the scopes whose head is past the newest anchor known from the restore check, and anchors them at once. It covers commits of a process that stopped or crashed before it anchored.
- **S3** Starting returns a handle. The control namespace and the namespace of each served app on each placement that hosts it are followed. Each wake of a feed goes to the writer, which anchors at the deployment's cadence. Stop ends the feeds, repeats the catch-up from the positions anchored so far, then flushes the writer.

<!-- src: packages/core/src/anchors/start-anchoring.ts:43, packages/core/src/anchors/start-anchoring.ts:14, packages/core/src/anchors/start-anchoring.ts:68-92, packages/core/src/anchors/start-anchoring.ts:60-67, packages/core/src/anchors/start-anchoring.ts:96-112, packages/core/src/anchors/start-anchoring.ts:115-124 -->

## Settings and limits

- `anchors.every`: option of `defineDeployment`; the cadence the writer keeps, see the page Anchor the scopes of a batch.

<!-- src: packages/core/src/anchors/start-anchoring.ts:57-58 -->

## Where to go next

- [Anchor the scopes of a batch](anchor-the-scopes-of-a-batch.md): what the writer does with each wake.
- [Start and stop the runtime](start-and-stop-the-runtime.md): the start that calls this flow.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
