# Perform the effects of a decision

<!-- page: template=flow-page/1 head=a1eff492 -->

After a decision's events are written, keelwerk runs the inline reactions and then each requested effect in order, inside the same unit.

<!-- src: packages/core/src/effects/run-kernel-effects.ts:36-41, packages/core/src/effects/perform-effects.ts:19-46 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Write rows, events and reactions](write-rows-events-and-reactions.md), [Run a reaction chain](run-a-reaction-chain.md).

This page is a hub. Each kind of effect has its own page, and the endings of those pages are listed there.

## Diagram

```mermaid
flowchart TD
  START(["A decision wrote its events"])
  S1[["Run a reaction chain"]]
  S2["Derive the id of each effect"]
  S3{"Which kind of effect?"}
  S4[["Run an invoke effect"]]
  S5[["Enqueue a command job"]]
  S6[["Set a timer"]]
  S7[["Cancel a timer"]]
  S8[["Request an erasure from an effect"]]
  S9[["Settle an external effect"]]
  S10[["Record an external effect"]]
  S11["Collect the ids of external effects"]
  E1(["E1: continues"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"invoke"| S4
  S3 -->|"enqueue"| S5
  S3 -->|"setTimer"| S6
  S3 -->|"cancelTimer"| S7
  S3 -->|"eraseOwnSubject"| S8
  S3 -->|"settle"| S9
  S3 -->|"external"| S10
  S4 --> S11
  S5 --> S11
  S6 --> S11
  S7 --> S11
  S8 --> S11
  S9 --> S11
  S10 --> S11
  S11 --> E1
  click S1 href "run-a-reaction-chain.md"
  click S4 href "run-an-invoke-effect.md"
  click S5 href "enqueue-a-command-job.md"
  click S6 href "set-a-timer.md"
  click S7 href "cancel-a-timer.md"
  click S8 href "request-an-erasure-from-an-effect.md"
  click S9 href "settle-an-external-effect.md"
  click S10 href "record-an-external-effect.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class S1,S4,S5,S6,S7,S8,S9,S10 link
```

Links in the diagram: [Run a reaction chain](run-a-reaction-chain.md), [Run an invoke effect](run-an-invoke-effect.md), [Enqueue a command job](enqueue-a-command-job.md), [Set a timer](set-a-timer.md), [Cancel a timer](cancel-a-timer.md), [Request an erasure from an effect](request-an-erasure-from-an-effect.md), [Settle an external effect](settle-an-external-effect.md), [Record an external effect](record-an-external-effect.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | Every effect ran without a refusal. | This flow sends no answer; the ids of the external effects go on to the commit of the unit. | `packages/core/src/effects/run-kernel-effects.ts:41` |

<!-- src: packages/core/src/effects/run-kernel-effects.ts:36-41, packages/core/src/effects/perform-effects.ts:20-46 -->

## Steps

- **S1** The inline reactions to the decision's events decide first, in module order, and so do the reactions to the events they write.
- **S2** An effect's id comes from the scope, the cause and the effect's index, so a decision that repeats requests the same ids.
- **S3** The decision's own effects run in order, then the effects the reactions requested, in the order the reactions ran. The kinds are `invoke`, `enqueue`, `setTimer`, `cancelTimer`, `eraseOwnSubject`, `settle` and `external`. An effect that fails fails the unit, which rolls back whole.
- **S11** An `external` effect adds its own id to the answer; an `invoke` effect adds the ids its command's effects returned.

<!-- src: packages/core/src/effects/run-kernel-effects.ts:36-40, packages/core/src/effects/perform-effects.ts:22-45, packages/core/src/effects/derive-effect-id.ts:12-14 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/effects/perform-effects.ts:19-46 -->

## Where to go next

- [Run an invoke effect](run-an-invoke-effect.md): a command that runs by value.
- [Enqueue a command job](enqueue-a-command-job.md): a command that runs after the commit.
- [Set a timer](set-a-timer.md): a keyed job that fires at a time.
- [Record an external effect](record-an-external-effect.md): a request to an executor or an outside performer.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
