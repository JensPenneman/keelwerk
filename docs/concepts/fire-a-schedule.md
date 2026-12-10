# Fire a schedule

<!-- page: template=flow-page/1 head=a1eff492 -->

The runtime starts the schedule ticker in a process with the work role; it runs a pass for each namespace at once and then every second.

<!-- src: packages/core/src/schedules/schedule-ticker.ts:57-156, packages/core/src/runtime/kernel-services.ts:14-20 -->

Reached from: [Build schedule entries](build-schedule-entries.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime starts the schedule ticker"])
  S1{"Start signal already aborted?"}
  S2{"Any namespace holds schedules?"}
  S3[["Run a schedule pass"]]
  S4["Start the pass timer"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 --> E3
  click S3 href "run-a-schedule-pass.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3 ok
  class S3 link
```

Links in the diagram: [Run a schedule pass](run-a-schedule-pass.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The signal of the start is already aborted. | No HTTP answer. The ticker is stopping; no pass runs and no timer starts. | [schedule-ticker-stop.test.ts](../../packages/core/src/schedules/schedule-ticker-stop.test.ts): "a ticker whose signal aborted before the start runs no pass" |
| E2 | `ok` | No served namespace other than the control namespace holds a schedule. | No HTTP answer. The start returns with no pass and no timer. | `packages/core/src/schedules/schedule-ticker.ts:83-85` |
| E3 | `ok` | At least one namespace holds schedules. | No HTTP answer. The start returns at once; the first pass runs in the background and the timer fires every `passEveryMs`. | [schedule-ticker.test.ts](../../packages/core/src/schedules/schedule-ticker.test.ts): "start does not wait for the first pass of a namespace that is not ready" |

<!-- src: packages/core/src/schedules/schedule-ticker.ts:77-80, packages/core/src/schedules/schedule-ticker.ts:82-85, packages/core/src/schedules/schedule-ticker.ts:143-153, packages/core/src/schedules/schedule-ticker-stop.test.ts:70, packages/core/src/schedules/schedule-ticker.test.ts:9, packages/core/src/schedules/schedule-ticker.ts:83-85 -->

## Steps

- **S1** The ticker has the id `core.schedules` and the role `work`. A start whose signal is already aborted marks it stopping and returns.
- **S2** A namespace counts when an app is served for it and its registry holds at least one schedule. A schedule entry carries `ref`, `every`, `scope` (`backend` or `each-tenant`), `invoke`, `module`, and optional `input` and `jitter`.
- **S3** The first pass starts at once and is not awaited, so a namespace that is not ready does not delay the runtime. Passes of one namespace never overlap; a trigger during a run asks for one more.
- **S4** The timer starts only when a namespace holds schedules, and it does not keep the process alive. A namespace whose pass failed is skipped until its retry time, after `backgroundRetryMs`; a pass that succeeds ends the pause.

<!-- src: packages/core/src/schedules/schedule-ticker.ts:72-80, packages/core/src/schedules/schedule-ticker.ts:82-86, packages/core/src/schedules/schedule-tick-job.ts:36-62, packages/core/src/schedules/schedule-ticker.ts:95-120, packages/core/src/schedules/schedule-ticker.ts:143-153, packages/core/src/schedules/schedule-ticker.ts:107-113, packages/core/src/schedules/schedule-ticker.ts:122-125, packages/core/src/schedules/schedule-ticker-retry.test.ts:34, packages/core/src/schedules/schedule-ticker-retry.test.ts:71 -->

## Settings and limits

- `passEveryMs`: ticker limit, default `1000`; the period of the timer.
- `retryMs`: ticker limit, default `60000`; a failed tick is tried again after this.
- A failed pass pauses its namespace for `1` second, doubled for each further failure up to `10` seconds, spread by 20 percent.
- A process that leaves service starts no further pass.

<!-- src: packages/core/src/schedules/default-schedule-limits.ts:5, packages/core/src/schedules/default-schedule-limits.ts:11, packages/core/src/runtime/background-retry-ms.ts:2-6, packages/core/src/schedules/schedule-ticker.ts:154-155, packages/core/src/schedules/tick-backend.ts:92, packages/core/src/schedules/defer-schedule-rows.ts:66 -->

## Where to go next

- [Run a schedule pass](run-a-schedule-pass.md): what one pass does.
- [Cancel schedule ticks at the stop deadline](cancel-schedule-ticks-at-the-stop-deadline.md): how the ticker stops.
- [Build schedule entries](build-schedule-entries.md): where a schedule entry comes from.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
