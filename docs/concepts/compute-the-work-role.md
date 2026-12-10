# Compute the work role

<!-- page: template=flow-page/1 head=a1eff492 -->

A process with the work role starts its workers; the work role names which queues get how many slots and which capabilities the process advertises.

<!-- src: packages/core/src/runtime/work-role.ts:17-48, packages/core/src/worker/create-worker.ts:22-30 -->

Reached from: [Start and stop the runtime](start-and-stop-the-runtime.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The workers service starts"])
  S1["Take the declared slots or the default"]
  S2["List action queues and executor queues"]
  S3{"Count for the queue above 0?"}
  S4["Give the queue its slots"]
  S5["Add named queues with a count above 0"]
  S6{"At most 10 distinct capabilities?"}
  S7["Build the capability lane sets"]
  E1(["E1: core.unsupported 422"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> S5
  S5 --> S6
  S6 -->|"no"| E1
  S6 -->|"yes"| S7
  S7 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unsupported` | `work.capabilities` holds more than 10 distinct values. | 422 with code `core.unsupported`: "A process advertises at most 10 capabilities, not" the number found. The start of the workers fails. | [capability-sets-of.test.ts](../../packages/core/src/executors/capability-sets-of.test.ts): "refuses more than ten distinct capabilities" |
| E2 | `ok` | Slots and capability sets are built. | No HTTP answer. A `WorkRole`: `slots`, `capabilitySets` and the build `revision`. | `packages/core/src/runtime/work-role.ts:43-47` |

<!-- src: packages/core/src/executors/capability-sets-of.ts:3-19, packages/core/src/runtime/work-role.ts:33-48, packages/core/src/executors/capability-sets-of.test.ts:16, packages/core/src/runtime/work-role.ts:43-47 -->

## Steps

- **S1** `RuntimeOptions.work.slots` is read; without it the slots are `{ '*': 4 }`, so every queue not named gets 4.
- **S2** The queues are the action queues `commands`, `reactions`, `schedules`, `timers` and `hooks`, then each queue an executor of a served app runs in.
- **S3** The count of a queue is its own entry in `slots`, else the `'*'` entry. A count that is 0, negative or absent leaves the queue out.
- **S4** A queue with a count above 0 gets that many slots.
- **S5** A named queue that is not in the list above is added too, when its count is above 0; `'*'` is skipped.
- **S6** The capabilities are made distinct and sorted. More than 10 are refused.
- **S7** Every subset of the capabilities becomes a lane text, the empty one first. An action job needs no capability; an executor job needs its own set.

<!-- src: packages/core/src/runtime/work-role.ts:5-6, packages/core/src/runtime/work-role.ts:34, packages/core/src/worker/action-queues.ts:8-14, packages/core/src/runtime/work-role.ts:9-15, packages/core/src/runtime/work-role.ts:36-39, packages/core/src/runtime/work-role.ts:40-42, packages/core/src/executors/capability-sets-of.ts:12-17, packages/core/src/executors/capability-sets-of.ts:18-23, packages/core/src/runtime/work-role.ts:21-22 -->

## Settings and limits

- `work.slots`: option, queue name to count, default `{ '*': 4 }`; `'*'` covers every queue not named.
- `work.capabilities`: option, list of names, default none; at most 10 distinct values.
- `work.drainSeconds`: option, default `60`; the time the services take to stop.

<!-- src: packages/core/src/runtime/work-role.ts:6, packages/core/src/runtime/work-role.ts:45, packages/core/src/executors/capability-sets-of.ts:4, packages/core/src/runtime/start-runtime-services.ts:12, packages/core/src/runtime/start-runtime-services.ts:173-176, packages/core/src/runtime/work-options.ts:5-7 -->

## Where to go next

- [Start and stop the runtime](start-and-stop-the-runtime.md): where the services start.
- [Stop the runtime](stop-the-runtime.md): how the services stop.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
