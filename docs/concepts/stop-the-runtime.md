# Stop the runtime

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller asks `Runtime.stop` to drain the process: calls in flight finish, listeners and services stop, and the process leaves its tables as `stopped`.

<!-- src: packages/core/src/runtime/stop-phase.ts:36-48, packages/core/src/runtime/start-runtime.ts:268-288 -->

Reached from: [Start and stop the runtime](start-and-stop-the-runtime.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller calls Runtime.stop"])
  S1{"Stop already asked?"}
  S2["Refuse new calls and mark draining"]
  S3["Close host, mounts, hubs and services"]
  S4["Wait for calls in flight"]
  S5["End the change feed and anchoring"]
  S6["Mark stopped and close the pool"]
  S7["Wait for the service give-back"]
  S8["Close the adapters"]
  S9{"Every wait settled without error?"}
  S10["Flush telemetry"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: passed through"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 --> S8
  S8 --> S9
  S9 -->|"yes"| S10
  S9 -->|"no"| E3
  S10 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
  class E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | A first `stop` is already running or done. | No HTTP answer. The promise of the first stop, so the stop runs once. | `packages/core/src/runtime/start-runtime.ts:270` |
| E2 | `ok` | The stop finishes, whether its waits ended on their own or at the deadline. | No HTTP answer. The promise resolves; the process row reads `stopped` and the adapters are closed. | [stop-phase.test.ts](../../packages/core/src/runtime/stop-phase.test.ts): "the adapters close only after the phases returned, which may outlast the deadline"; [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "stop marks the process stopped and drains: the invocation in flight finishes, a new one is refused" |
| E3 | `passed through` | A wait rejects, or closing the computation pool or the service give-back rejects. | No HTTP answer. The promise rejects with that error. | `packages/core/src/runtime/stop-phase.ts:77-93` |

<!-- src: packages/core/src/runtime/start-runtime.ts:268-288, packages/core/src/runtime/stop-phase.ts:49-94, packages/core/src/runtime/stop-phase.ts:10-20, packages/core/src/runtime/stop-phase.test.ts:85, packages/testing/test/kernel/runtime-boot.test.ts:121, packages/core/src/runtime/start-runtime.ts:270, packages/core/src/runtime/stop-phase.ts:77-93 -->

## Steps

- **S1** The first call logs the phase `stop` and keeps its promise; every further call returns that promise.
- **S2** The invoker takes no new call and answers `core.unavailable` to one that arrives. The process row becomes `draining`; a failed write is logged as a warning and the stop goes on.
- **S3** The HTTP host stops accepting, each mount and each live hub closes, and the started services stop. A host or hub failure is logged; a mount failure is not logged. None of them ends the stop.
- **S4** Calls in flight run until the deadline; the wait ends when they finish or the deadline passes.
- **S5** The change feed ends and the chain anchors still waiting are written, each bounded by the time left.
- **S6** The process row becomes `stopped`, a failed write is logged, and the computation pool closes without a bound of its own.
- **S7** The services that gave up at the deadline return what they hold in the store; the wait for it ends at most 5 seconds after the deadline (`expireWaitMs`).
- **S8** Every adapter closes with the time left; the closes are all awaited, so none rejects.
- **S9** An error from a wait of S3 to S7 rejects the stop at that point. S8 never rejects.
- **S10** Telemetry flushes for the time left; a flush never rejects.

<!-- src: packages/core/src/runtime/start-runtime.ts:268-288, packages/core/src/runtime/draining-invoker.ts:38-43, packages/core/src/runtime/stop-phase.ts:54-59, packages/core/src/runtime/stop-phase.ts:60-75, packages/core/src/runtime/stop-phase.ts:76-81, packages/core/src/runtime/stop-phase.ts:82-88, packages/core/src/runtime/stop-phase.ts:89-93, packages/core/src/runtime/register-telemetry.ts:65-81 -->

## Settings and limits

- `deadlineMs`: the argument of `stop`; every wait of S3 to S5 ends by it, and the adapters close with the time left.
- `work.drainSeconds`: option of a process with the work role, default `60`; bounds how long the services take to stop.
- The give-back of services and a start chain still running at the deadline wait at most 5 seconds more.

<!-- src: packages/core/src/runtime/stop-phase.ts:44-52, packages/core/src/runtime/start-runtime-services.ts:12, packages/core/src/runtime/start-runtime-services.ts:20, packages/core/src/runtime/start-runtime-services.ts:164-196 -->

## Where to go next

- [Start and stop the runtime](start-and-stop-the-runtime.md): the phases the stop closes.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
