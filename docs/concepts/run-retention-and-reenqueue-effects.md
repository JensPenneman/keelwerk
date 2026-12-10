# Run retention and re-enqueue unsettled effects

<!-- page: template=flow-page/1 head=a1eff492 -->

After a restore or a rebuild of a backend or tenant, every effect still `requested` gets the job its request enqueued, unless that job is alive.

<!-- src: packages/core/src/control/reenqueue-unsettled-effects.ts:17-44, packages/core/src/runtime/rebuild-scope.ts:12-18, packages/core/src/runtime/restore-check.ts:105-126 -->

Reached from: [Hold and restore a backend](hold-and-restore-a-backend.md), [@keelwerk/core](../../packages/core/README.md).

The record of what the retention worker removed is a part page: [Record a retention run](record-a-retention-run.md).

## Diagram

```mermaid
flowchart TD
  START(["A restore or rebuild reaches a scope"])
  S1{"The scope is a backend or tenant?"}
  S2{"A page of requested effects is read?"}
  S3{"The effect has an outside performer?"}
  S4{"It has a deadline and a known type?"}
  S5{"A deadline job is alive?"}
  S6["Enqueue the deadline job again"]
  S7{"Its type and executor are known?"}
  S8{"An effect job is alive?"}
  S9["Enqueue the effect job again"]
  S10{"More requested effects are left?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: passed through"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E3
  S2 -->|"yes"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S7
  S4 -->|"no"| S10
  S4 -->|"yes"| S5
  S5 -->|"yes"| S10
  S5 -->|"no"| S6
  S6 --> S10
  S7 -->|"no"| S10
  S7 -->|"yes"| S8
  S8 -->|"yes"| S10
  S8 -->|"no"| S9
  S9 --> S10
  S10 -->|"yes"| S2
  S10 -->|"no"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The scope is the deployment, or the registry has no `core.effect` entity. | The number 0; nothing is read or enqueued. | none |
| E2 | `ok` | Every page of requested effects is handled. | The number of jobs enqueued. | [reenqueue-unsettled-effects.test.ts](../../packages/core/src/control/reenqueue-unsettled-effects.test.ts): "every requested effect with an executor gets its job again, keyed by its effect id"; [reenqueue-unsettled-effects.test.ts](../../packages/core/src/control/reenqueue-unsettled-effects.test.ts): "an effect whose job is alive in any state, running included, gets no second job" |
| E3 | `passed through` | A store or configuration read or an enqueue fails. | The failure rejects, so the restore check fails the start and finds the restore again. | [reenqueue-unsettled-effects.test.ts](../../packages/core/src/control/reenqueue-unsettled-effects.test.ts): "a type the registry lacks is logged and skipped, and a failing enqueue fails the restore check" |

<!-- src: packages/core/src/control/reenqueue-unsettled-effects.ts:46-49, packages/core/src/control/reenqueue-unsettled-effects.ts:143-148, packages/core/src/control/reenqueue-unsettled-effects.ts:29-31, packages/core/src/control/reenqueue-unsettled-effects.test.ts:126, packages/core/src/control/reenqueue-unsettled-effects.test.ts:170, packages/core/src/control/reenqueue-unsettled-effects.test.ts:159 -->

## Steps

- **S1** A rebuild (`RuntimeControl.rebuild`) refuses the deployment id as unsupported before this step. The restore check skips the deployment scope.
- **S2** Rows with status `requested` are read in pages of 100, sorted by id.
- **S3** An effect is performed by an executor in this process, or by an outside performer.
- **S4** An outside performer's effect without a deadline has no job to restore. An unknown type is logged with the effect id and type, then skipped.
- **S5** A job is alive in any state, running included. The deadline job has the key `core.deadline:<effect id>`.
- **S6** The deadline job is enqueued at the row's `deadline`, as the module's service principal, with the cause of the request.
- **S7** An unknown type or an unknown executor is logged, then skipped.
- **S8** The effect job is keyed by the effect id.
- **S9** The effect job is enqueued at the `runAt` it was requested for, with the effect's configuration.
- **S10** The cause comes from the `requested` event of the effect: the actor, the cause event and the reaction lineage; without a readable record, the command. Jobs are counted and never refused by a queued cap.

<!-- src: packages/core/src/runtime/rebuild-scope.ts:28-31, packages/core/src/runtime/restore-check.ts:106-117, packages/core/src/control/reenqueue-unsettled-effects.ts:15, packages/core/src/control/reenqueue-unsettled-effects.ts:53-66, packages/core/src/control/reenqueue-unsettled-effects.ts:80-107, packages/core/src/control/reenqueue-unsettled-effects.ts:108-143, packages/core/src/control/effect-cause-of.ts:15-45 -->

## Settings and limits

- At most `100` effect rows are read at a time; every page is handled.
- The jobs take the lane's cap and weight from the quota limits read before each job, and carry no queued cap.

<!-- src: packages/core/src/control/reenqueue-unsettled-effects.ts:15, packages/core/src/control/reenqueue-unsettled-effects.ts:28-30, packages/core/src/control/reenqueue-unsettled-effects.ts:79 -->

## Where to go next

- [Record a retention run](record-a-retention-run.md): what one retention pass stores.
- [Hold and restore a backend](hold-and-restore-a-backend.md): tenants held after a restore.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
