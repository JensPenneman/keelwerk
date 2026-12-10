# Register placements and processes

<!-- page: template=flow-page/1 head=a1eff492 -->

At start the runtime finds or records the deployment id, records the placements as rows and registers its own process, which then keeps a heartbeat.

<!-- src: packages/core/src/control/resolve-deployment-id.ts:18-75, packages/core/src/control/register-placements.ts:13-72, packages/core/src/control/register-process.ts:11-31, packages/core/src/runtime/connect-phase.ts:146-156, packages/core/src/runtime/connect-phase.ts:270-296 -->

Reached from: [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime connects at start"])
  S1["Open a probe connection to the control adapter"]
  S2{"A schema planner is given?"}
  S3{"The adapter is the memory dialect?"}
  S4["Provision the control namespace"]
  S5{"A deployment id is recorded?"}
  S6["Record a new deployment id"]
  S7{"An id is recorded after this?"}
  S8["Register the placements"]
  S9{"A placement runs in one process only?"}
  S10{"Another live process is registered?"}
  S11["Register the process as starting"]
  E1(["E1: core.validation 422"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| S3
  S2 -->|"yes"| S4
  S3 -->|"no"| E1
  S3 -->|"yes"| S8
  S4 --> S5
  S5 -->|"yes"| S8
  S5 -->|"no"| S6
  S6 --> S7
  S7 -->|"no"| E2
  S7 -->|"yes"| S8
  S8 --> S9
  S9 -->|"no"| S11
  S9 -->|"yes"| S10
  S10 -->|"yes"| E3
  S10 -->|"no"| S11
  S11 --> E4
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
| E1 | `core.validation` | The control adapter needs a schema planner and none is in the deployment's infrastructure, and the adapter is not the memory dialect. | 422: `The control adapter "<name>" needs the schema planner in the deployment's infrastructure to create the control namespace.` The start fails. | none |
| E2 | `core.internal` | No deployment id is recorded after the record step. | 500: "The deployment id was not recorded." The start fails. | none |
| E3 | `core.unavailable` | A placement is single-process and another process that is not stopped has a heartbeat younger than 30 seconds. | 503: "A placement of this deployment runs in one process only, and another process is registered." The start fails. | [runtime-boot-refusals.test.ts](../../packages/testing/test/kernel/runtime-boot-refusals.test.ts): "an in-memory placement refuses a second process" |
| E4 | `ok` | The process is registered. | The start goes on; the process row has the state `starting`. | none |

<!-- src: packages/core/src/control/resolve-deployment-id.ts:44-51, packages/core/src/control/resolve-deployment-id.ts:69-70, packages/core/src/runtime/connect-phase.ts:272-292, packages/testing/test/kernel/runtime-boot-refusals.test.ts:83, packages/core/src/control/register-process.ts:11-31 -->

## Steps

- **S1** A short probe connection reads or records the deployment id and closes again. Its connect waits while the database is not reachable.
- **S2** Without a planner the control namespace cannot be created.
- **S3** The memory dialect mints a fresh id and records nothing.
- **S4** The planner provisions the control namespace, idempotently, before the id is read from the `keelwerk.deployment` track of the control root.
- **S5** The id is the earliest record of that track, so concurrent first boots keep the earliest id. It is a UUIDv7, never derived from the url.
- **S6** The new id is recorded as the one record of the track.
- **S7** The id is read back; the earliest record wins.
- **S8** `registerPlacements` creates a `core.placement` row for each placement missing, and updates a row whose adapter or strategy differs. The strategy is `shared-tables`, `schema-per-tenant` or `database-per-tenant`, else `shared-tables`. It answers the row id by name.
- **S9** A placement is single-process when its adapter reports `processes` as `single`.
- **S10** A process counts as live when its state is not `stopped` and its heartbeat is younger than `presumedGoneAfterMs`.
- **S11** `registerProcess` writes a `core.process` row with node, the roles it is given (`serve`, `work`, or both), build id, revision, state `starting` and a heartbeat. `heartbeatProcess` then stamps it every `heartbeatEveryMs`; `setProcessState` moves it to `ready`, `draining` or `stopped`.

<!-- src: packages/core/src/control/resolve-deployment-id.ts:36-75, packages/core/src/control/recorded-deployment-id.ts:9-17, packages/core/src/control/register-placements.ts:6-72, packages/core/src/runtime/connect-phase.ts:272-295, packages/core/src/control/register-process.ts:12-31, packages/core/src/control/heartbeat-process.ts:5-9, packages/core/src/control/set-process-state.ts:5-13, packages/core/src/runtime/start-phase.ts:43-47 -->

## Settings and limits

- `heartbeatEveryMs`: fixed, `10000` milliseconds; how often a live process stamps its `core.process` row.
- `presumedGoneAfterMs`: fixed, `30000` milliseconds; how old a heartbeat may be before the process is presumed gone.

<!-- src: packages/core/src/control/heartbeat-every-ms.ts:2, packages/core/src/control/presumed-gone-after-ms.ts:2 -->

## Where to go next

- [Run a control command](run-a-control-command.md): the write path of each registration.
- [Create a backend](create-a-backend.md): a backend names a placement of the deployment.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
