# Run an effect deadline job

<!-- page: template=flow-page/1 head=a1eff492 -->

A deadline job settles an effect that an outside performer has not settled by its deadline, as failed with a deadline error.

<!-- src: packages/core/src/executors/run-deadline-job.ts:19-47, packages/core/src/worker/run-job.ts:68-84 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Run an effect job](run-an-effect-job.md).

An outside performer is a party outside keelwerk that settles the effect itself. The deadline job is queued with the effect and runs when the deadline passes.

## Diagram

```mermaid
flowchart TD
  START(["A worker takes a deadline job"])
  S1{"Job names an effect?"}
  S2{"App has the effect entity?"}
  S3{"Effect row still requested?"}
  S4[["Settle an effect"]]
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: succeeded"])
  E4(["E4: succeeded"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| S4
  S4 --> E3
  S3 -->|"no"| E4
  click S4 href "settle-an-effect.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3,E4 ok
  class E1,E2 err
  class S4 link
```

Links in the diagram: [Settle an effect](settle-an-effect.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The run of the job names no effect. | No HTTP answer. The job rejects: "A deadline job carries no effect." | none |
| E2 | `core.internal` | The app has no `core.effect` entity. | No HTTP answer. The job rejects with a `core.internal` error. | none |
| E3 | `succeeded` | The effect is still `requested` at its deadline. | No HTTP answer. The effect settles `failed` with `core.effect_deadline`; the job completes. | [external-performer-deadlines.test.ts](../../packages/testing/test/kernel/external-performer-deadlines.test.ts): "an effect past its deadline settles failed with core.effect_deadline and its continuation runs" |
| E4 | `succeeded` | The effect row is missing or settled already. | No HTTP answer. Nothing is written for the effect; the job completes. | [external-performer-deadlines.test.ts](../../packages/testing/test/kernel/external-performer-deadlines.test.ts): "settle then deadline: the settle cancels the deadline job and the effect keeps its one settled record" |

<!-- src: packages/core/src/executors/run-deadline-job.ts:19-47, packages/core/src/errors/core-error-codes.ts:125-129, packages/testing/test/kernel/external-performer-deadlines.test.ts:11, packages/testing/test/kernel/external-performer-deadlines.test.ts:30 -->

## Steps

- **S1** The worker calls this runner for a job whose run names an effect deadline. Any other job shape is not handled here.
- **S2** The quota view is fetched and a unit of the job's scope is opened.
- **S3** The row is read without a lock. The settle itself checks the status again under the lock of the row.
- **S4** The settle writes `failed` with the closed error `core.effect_deadline` and the attempts counted on the row. The continuation of the effect runs with that failure.

<!-- src: packages/core/src/executors/run-deadline-job.ts:19-47, packages/core/src/executors/settle-effect.ts:33-124 -->

## Settings and limits

- The effect's `deadline` sets when the job runs.

<!-- src: packages/core/src/executors/run-deadline-job.ts:19-47, packages/testing/test/kernel/effect-deadline-format.test.ts:15 -->

## Where to go next

- [Settle an effect](settle-an-effect.md): the status, the record and the continuation.
- [Run an effect job](run-an-effect-job.md): the job of an effect with an executor.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
