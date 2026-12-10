# Cancel a timer

<!-- page: template=flow-page/1 head=a1eff492 -->

A decision cancels the timer of its own module by key; the pending job, or its running attempt, is cancelled in the same unit.

<!-- src: packages/core/src/effects/run-timer-effects.ts:84-95 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Perform the effects of a decision](perform-the-effects-of-a-decision.md), [Set a timer](set-a-timer.md).

## Diagram

```mermaid
flowchart TD
  START(["A decision returns a cancelTimer effect"])
  S1["Build the key of the module's timer"]
  S2["Cancel the job in the timers queue"]
  E1(["E1: continues"])
  START --> S1
  S1 --> S2
  S2 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The cancel reaches the job store. | This flow sends no answer; the cancel commits with the unit. | `packages/core/src/effects/run-timer-effects.ts:88-94` |

<!-- src: packages/core/src/effects/run-timer-effects.ts:88-94 -->

## Steps

- **S1** The key is the module's id, a colon and the digest of the key the module wrote, so a module reaches only its own timers.
- **S2** The cancel goes to the job store for the `timers` queue. It reaches a pending job and a running attempt.

<!-- src: packages/core/src/effects/timer-key.ts:9-11, packages/core/src/effects/job-key-digest.ts:1-20, packages/core/src/effects/run-timer-effects.ts:84-95 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/effects/run-timer-effects.ts:84-95 -->

## Where to go next

- [Set a timer](set-a-timer.md): set a timer under a key.
- [Perform the effects of a decision](perform-the-effects-of-a-decision.md): the step that runs this effect.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
