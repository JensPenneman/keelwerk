# Anchor the scopes of a batch

<!-- page: template=flow-page/1 head=a1eff492 -->

The anchor writer takes the scopes a change batch names and appends the newest chained event of each to every ledger sink, at most once per cadence. A check can then find a chain that was rewritten or restored from an older copy.

<!-- src: packages/core/src/anchors/create-anchor-writer.ts:36-187, packages/core/src/anchors/latest-chain-event.ts:5-21 -->

Reached from: [Start and stop the anchoring](start-and-stop-the-anchoring.md), [Verify the chain against its anchors](verify-the-chain-against-its-anchors.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A batch, a catch-up or a flush names scopes"])
  S1{"Any ledger sink?"}
  S2{"Any scope due?"}
  S3{"Lookup of the scopes answers?"}
  S5{"Scope has a chained event not anchored?"}
  S4{"Head of the scope readable?"}
  S6{"At least one sink takes the anchors?"}
  E1(["E1: nothing to do"])
  E2(["E2: left for next run"])
  E3(["E3: passed through"])
  E4(["E4: nothing to do"])
  E5(["E5: left for next run"])
  E6(["E6: done"])
  E7(["E7: left for next run"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E5
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"yes"| E6
  S6 -->|"no"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E4,E5,E6,E7 ok
  class E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `nothing to do` | The writer has no ledger sink. | No HTTP answer. The promise resolves and nothing is written. | `packages/core/src/anchors/create-anchor-writer.ts:172` |
| E2 | `left for next run` | Every named scope was anchored less than one cadence ago. | No HTTP answer. The scopes wait: a timer set to the time left, the next batch that names them, or a flush brings them back. | [anchors-writer.test.ts](../../packages/testing/test/kernel/anchors-writer.test.ts): "batch cadence: at most once per second per scope; the held-back head waits for the next batch or the flush"; "a scope held back by the cadence is anchored by the timer when no later batch comes" |
| E3 | `passed through` | The lookup of the due scopes throws. | No HTTP answer. The promise rejects with the error. Every due scope waits for the next chance. | [anchors-writer.test.ts](../../packages/testing/test/kernel/anchors-writer.test.ts): "a scope whose head cannot be read, or a lookup that throws, does not cost the other scopes their anchor" |
| E4 | `nothing to do` | The scope has no event with a hash, or its newest chained event is at the position already anchored. | No HTTP answer. The scope writes no record and leaves the waiting set. | [anchors-writer.test.ts](../../packages/testing/test/kernel/anchors-writer.test.ts): "a scope with no event gets no anchor"; [anchors-sinks.test.ts](../../packages/testing/test/kernel/anchors-sinks.test.ts): "seeded with the anchors already in the sinks, it does not anchor the same position again" |
| E5 | `left for next run` | Reading the newest chained event of a scope fails. | No HTTP answer. An error "the chain head of a scope could not be read for its anchor" is logged. The scope waits; the other scopes still get their anchors. | [anchors-writer.test.ts](../../packages/testing/test/kernel/anchors-writer.test.ts): "a scope whose head cannot be read, or a lookup that throws, does not cost the other scopes their anchor" |
| E6 | `done` | At least one sink appends the anchor records. | No HTTP answer. Each record holds the scope id, position, hash, stream, the time in milliseconds and the writer's process and build. A sink that refused is logged and counted. | [anchors-writer.test.ts](../../packages/testing/test/kernel/anchors-writer.test.ts): "writes the head of a scope: its latest position, hash, stream, time and writer"; "a sink that fails is logged and the others still get the batch; with every sink failing the scope is tried again" |
| E7 | `left for next run` | Every sink refuses the append. | No HTTP answer. Each refusal is logged and counted in the status of its sink. The scopes wait. | [anchors-writer.test.ts](../../packages/testing/test/kernel/anchors-writer.test.ts): "a sink that fails is logged and the others still get the batch; with every sink failing the scope is tried again"; [anchors-sinks.test.ts](../../packages/testing/test/kernel/anchors-sinks.test.ts): "keeps the last failure and the count of refused appends per sink" |

<!-- src: packages/core/src/anchors/create-anchor-writer.ts:167-173, packages/core/src/anchors/create-anchor-writer.ts:73-83, packages/core/src/anchors/create-anchor-writer.ts:84-91, packages/core/src/anchors/create-anchor-writer.ts:98-125, packages/core/src/anchors/create-anchor-writer.ts:131-158, packages/core/src/anchors/create-anchor-writer.ts:54-72, packages/testing/test/kernel/anchors-writer.test.ts:18, packages/testing/test/kernel/anchors-writer.test.ts:49, packages/testing/test/kernel/anchors-writer.test.ts:106, packages/testing/test/kernel/anchors-writer.test.ts:147, packages/testing/test/kernel/anchors-writer.test.ts:177, packages/testing/test/kernel/anchors-writer.test.ts:233, packages/testing/test/kernel/anchors-sinks.test.ts:8, packages/testing/test/kernel/anchors-sinks.test.ts:48 -->

## Steps

- **S1** Calls run one after the other. `onBatch` names the scopes of a change batch, `anchorNow` anchors them whatever their cadence, and `flush` anchors every scope still waiting.
- **S2** A scope is due when it was never anchored, when one cadence has passed since its last anchor, or when the call forces it. The other scopes wait.
- **S3** The lookup turns the scope ids into storage targets; ids that resolve to nothing are left out.
- **S5** An anchor pins the newest event that carries a hash. A transient record at the head is stepped over, so a scope whose head is transient is not anchored again at the same position.
- **S4** The head is read in a read-only unit of the scope.
- **S6** The anchors of one batch go to every sink at once. One sink that takes them keeps the anchor in the ledger.

<!-- src: packages/core/src/anchors/anchor-writer.ts:5-14, packages/core/src/anchors/create-anchor-writer.ts:73-79, packages/core/src/anchors/create-anchor-writer.ts:84-91, packages/core/src/anchors/latest-chain-event.ts:5-21, packages/core/src/anchors/create-anchor-writer.ts:98-101, packages/core/src/anchors/create-anchor-writer.ts:132-154 -->

## Settings and limits

- `anchors.every`: option of `defineDeployment`; `'batch'` by default, which allows one anchor per scope per second, or an ISO 8601 duration. A text that is no duration is a validation error.
- `sinks`: the ledger sinks the anchors go to. Without a sink the writer does nothing.

<!-- src: packages/core/src/anchors/anchor-cadence-ms.ts:3-13, packages/core/src/anchors/create-anchor-writer.ts:12-34 -->

## Where to go next

- [Start and stop the anchoring](start-and-stop-the-anchoring.md): what feeds the writer.
- [Verify the chain against its anchors](verify-the-chain-against-its-anchors.md): how the anchors are used.
- [Write and read the ledger file](write-and-read-the-ledger-file.md): a file sink that stores the anchor records.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
