# Cancel schedule ticks at the stop deadline

<!-- page: template=flow-page/1 head=a1eff492 -->

When the runtime stops, the schedule ticker ends its timer, waits for the passes in flight until the deadline and then cancels what is left.

<!-- src: packages/core/src/schedules/schedule-ticker.ts:157-185 -->

Reached from: [Fire a schedule](fire-a-schedule.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime stops the schedule ticker"])
  S1["Stop the timer and mark every namespace stopping"]
  S2{"Any pass or tick still running?"}
  S3["Wait for them until the deadline"]
  S4{"All settled before the deadline?"}
  S5["Abort the open units and warn"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | No pass and no tick is running. | No HTTP answer. The stop returns at once. | `packages/core/src/schedules/schedule-ticker.ts:163` |
| E2 | `ok` | Every running pass and tick settles by the deadline. | No HTTP answer. The stop returns after they settle. | `packages/core/src/schedules/schedule-ticker.ts:174-178` |
| E3 | `ok` | A pass or tick is still running at the deadline. | No HTTP answer. The open units are aborted with `core.unavailable`, a warning counts the tasks, and nothing is written. | [schedules.test.ts](../../packages/testing/test/kernel/schedules.test.ts): "a tick held past the stop deadline is abandoned once and writes nothing" |

<!-- src: packages/core/src/schedules/schedule-ticker.ts:157-185, packages/core/src/schedules/schedule-ticker-stop.test.ts:15, packages/testing/test/kernel/schedules.test.ts:138, packages/core/src/schedules/schedule-ticker.ts:163, packages/core/src/schedules/schedule-ticker.ts:174-178 -->

## Steps

- **S1** The timer is cleared, so no further pass starts. A process that leaves service does the same when its signal aborts.
- **S2** The pending work is every running pass and every running namespace task.
- **S3** The wait is the deadline minus the wall clock, never below 0. The deadline is wall-clock time.
- **S4** A pass that fails while the ticker is stopping is not logged as a failed pass; the same failure is logged when it is not stopping.
- **S5** Each namespace's abandon signal aborts with `core.unavailable`: "The schedule ticker stopped at its deadline." The warning reads "a schedule tick was abandoned at the stop deadline".

<!-- src: packages/core/src/schedules/schedule-ticker.ts:66-70, packages/core/src/schedules/schedule-ticker.ts:154-155, packages/core/src/schedules/schedule-ticker.ts:159-163, packages/core/src/schedules/schedule-ticker.ts:164-178, packages/core/src/schedules/schedule-ticker.ts:112-113, packages/core/src/schedules/schedule-ticker-stop.test.ts:45, packages/core/src/schedules/schedule-ticker.ts:179-184 -->

## Settings and limits

- `deadline`: the argument of `stop`, an instant; the wait for the schedule work ends at it.

<!-- src: packages/core/src/schedules/schedule-ticker.ts:157-168 -->

## Where to go next

- [Fire a schedule](fire-a-schedule.md): how the ticker starts.
- [Run a schedule pass](run-a-schedule-pass.md): the pass that a stop can cut short.
- [Stop the runtime](stop-the-runtime.md): the stop that calls the ticker.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
