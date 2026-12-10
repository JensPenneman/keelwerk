# Enqueue a schedule tick

<!-- page: template=flow-page/1 head=a1eff492 -->

A backend task runs its due ticks one by one; each tick claims its row and enqueues one job that runs the schedule's command.

<!-- src: packages/core/src/schedules/tick-backend.ts:39-114, packages/core/src/schedules/run-schedule-tick.ts:28-97 -->

Reached from: [Run a schedule pass](run-a-schedule-pass.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A backend task takes its due ticks"])
  S1{"Stop asked?"}
  S2{"Backend budget left?"}
  S3["Provision the job group of each-tenant schedules"]
  S4{"Schedule invokes a command of the app?"}
  S5{"Input builds and validates?"}
  S6{"Quota read and unit succeed?"}
  S7{"Tick still unclaimed?"}
  S8["Enqueue the tick job"]
  E1(["E1: continues"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  E6(["E6: ok"])
  E7(["E7: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"fails"| E4
  S6 -->|"abandoned"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 --> E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4,E5 neutral
  class E6,E7 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The ticker is stopping. | No HTTP answer. The backend task returns and leaves its remaining ticks due. | `packages/core/src/schedules/tick-backend.ts:55` |
| E2 | `continues` | The task used its `backendBudgetMs`. | No HTTP answer. The task returns, marks work left over and keeps its rows due. | [run-schedule-pass-budget.test.ts](../../packages/core/src/schedules/run-schedule-pass-budget.test.ts): "a backend whose units are slow gives its slot back after its budget and leaves its rows due" |
| E3 | `continues` | The command is missing, or the input fails to build or validate. | No HTTP answer. The row moves to the next grid tick; the pass logs the schedule once, with the code of the first failure. | [run-schedule-pass.test.ts](../../packages/core/src/schedules/run-schedule-pass.test.ts): "a build failure skips the tick"; "ticks whose input cannot be built are logged once per schedule and pass, over all backends" |
| E4 | `continues` | The quota read or the unit fails, or the unit passes `unitTimeoutMs`. | No HTTP answer. A warning is logged; the row is retried at the earlier of the next grid tick and `retryMs` ahead. | [run-schedule-pass-identity.test.ts](../../packages/core/src/schedules/run-schedule-pass-identity.test.ts): "a tick whose unit failed is retried under its command id and its at, never the retry time" |
| E5 | `continues` | The stop deadline abandons the task. | No HTTP answer. The task returns silently; the unit commits nothing. | [schedules.test.ts](../../packages/testing/test/kernel/schedules.test.ts): "a tick held past the stop deadline is abandoned once and writes nothing" |
| E6 | `ok` | Another process already claimed the tick. | No HTTP answer. `taken`: nothing is enqueued here. | [schedules.test.ts](../../packages/testing/test/kernel/schedules.test.ts): "an each-tenant schedule enqueues one job per tenant per tick with two tickers"; [schedules.postgres.test.ts](../../packages/testing/test/kernel/schedules.postgres.test.ts): "two runtimes on one database tick each tenant once" |
| E7 | `ok` | The tick is claimed and its job is enqueued. | No HTTP answer. `enqueued`: one job in the queue `schedules`, with the tick's command id as its key. | [run-schedule-tick-limits.test.ts](../../packages/core/src/schedules/run-schedule-tick-limits.test.ts): "takes the tenant limits of its queue and carries no queued cap, though the cap is full"; [schedules.test.ts](../../packages/testing/test/kernel/schedules.test.ts): "an each-tenant schedule enqueues one job per tenant per tick with two tickers" |

<!-- src: packages/core/src/schedules/tick-backend.ts:55, packages/core/src/schedules/tick-backend.ts:56-59, packages/core/src/schedules/tick-backend.ts:93-104, packages/core/src/schedules/tick-backend.ts:82, packages/core/src/schedules/tick-backend.ts:106-111, packages/core/src/schedules/run-schedule-tick.ts:44-60, packages/core/src/schedules/run-schedule-tick.ts:62-72, packages/core/src/schedules/run-schedule-tick.ts:73-87, packages/core/src/schedules/run-schedule-tick.ts:94-95, packages/core/src/schedules/run-schedule-pass-budget.test.ts:22, packages/core/src/schedules/run-schedule-pass.test.ts:105, packages/core/src/schedules/run-schedule-pass.test.ts:122, packages/core/src/schedules/run-schedule-pass-identity.test.ts:26, packages/testing/test/kernel/schedules.test.ts:138, packages/core/src/schedules/run-schedule-tick-limits.test.ts:28, packages/testing/test/kernel/schedules.test.ts:28, packages/testing/test/kernel/schedules.test.ts:28, packages/testing/test/kernel/schedules.postgres.test.ts:13 -->

## Steps

- **S1** The task checks the stop before each tick.
- **S2** The budget is `backendBudgetMs` of wall time from the start of the task.
- **S3** An each-tenant schedule provisions its job group `core.schedule:<ref>:<backendId>` once per process, with concurrency 4 in the namespace.
- **S4** The schedule's `invoke` must name a command of the app; otherwise the tick fails at its build stage.
- **S5** The input comes from the schedule's `input` function, called with the tick instant and the scope level, and defaults to `{}`; it is validated against the command's input schema. A row off the grid stands for the grid point before it.
- **S6** The quota cache is asked first, so the job's lane takes the tenant's limits. A unit failure is wrapped in a tick error of stage `unit`.
- **S7** The unit claims the row by moving `nextTick` to the next grid point after the clock reading; a claim that moves nothing means another process won.
- **S8** The job runs the command as the module's service principal. The command id is the schedule, scope, period and tick together, so a retry never duplicates it. The job waits for its jitter, and a tenant job joins the group.

<!-- src: packages/core/src/schedules/tick-backend.ts:55-59, packages/core/src/schedules/provision-schedule-group.ts:12-34, packages/core/src/schedules/schedule-group.ts:8-10, packages/core/src/schedules/run-schedule-tick.ts:44-50, packages/core/src/schedules/run-schedule-tick.ts:55-61, packages/core/src/schedules/tick-of-row.ts:13-20, packages/core/src/schedules/run-schedule-tick.ts:63-71, packages/core/src/schedules/run-schedule-tick.ts:94-95, packages/core/src/schedules/schedule-tick-job.ts:35-63, packages/core/src/schedules/schedule-command-id.ts:11-23 -->

## Settings and limits

- `backendBudgetMs`: ticker limit, default `5000`; wall time one backend task keeps its slot.
- `unitTimeoutMs`: ticker limit, default `10000`; wall time one unit may take.
- `retryMs`: ticker limit, default `60000`; a failed tick is tried again after this.
- Held rows stay in memory, at most `1000`; the oldest drops first.

<!-- src: packages/core/src/schedules/default-schedule-limits.ts:11, packages/core/src/schedules/default-schedule-limits.ts:14-15, packages/core/src/schedules/hold-schedule-row.ts:3, packages/core/src/schedules/hold-schedule-row.ts:11-15 -->

## Where to go next

- [Run a schedule pass](run-a-schedule-pass.md): what hands ticks to a backend.
- [Fire a schedule](fire-a-schedule.md): the timer behind every pass.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
