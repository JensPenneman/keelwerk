# Settle an effect

<!-- page: template=flow-page/1 head=a1eff492 -->

Settling gives an effect its final status once, writes the settled record, hands the outcome to the continuation and destroys the input secrets.

<!-- src: packages/core/src/executors/settle-effect.ts:18-125 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Begin an effect attempt](begin-an-effect-attempt.md), [End an effect attempt](end-an-effect-attempt.md), [Settle after a failed end](settle-after-a-failed-end.md), [Run an effect deadline job](run-an-effect-deadline-job.md).

An effect ends as `succeeded` with its output, as `failed` with a closed error, or as `abandoned` when the destination may have acted. The continuation is a command that the requesting module names to run on the outcome.

## Diagram

```mermaid
flowchart TD
  START(["A job settles an effect"])
  S1{"Row status is requested?"}
  S2{"App has the effect entity?"}
  S3["Lock the row and read it again"]
  S4{"Row still requested?"}
  S5["Write the settled record"]
  S6{"Continuation names a known command?"}
  S7["Queue the continuation job"]
  S8{"Unit accepts the record and the job?"}
  S9{"Executor is inline?"}
  S10["Destroy the input secret keys"]
  E1(["E1: no write"])
  E2(["E2: core.internal 500"])
  E3(["E3: passed through"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"yes"| S7
  S7 --> S8
  S6 -->|"no"| S8
  S8 -->|"no"| E3
  S8 -->|"yes"| S9
  S9 -->|"yes"| E4
  S9 -->|"no"| S10
  S10 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3,E4 neutral
  class E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `no write` | The row is already `succeeded`, `failed` or `abandoned`, or settled while this settle waited for the lock. | The answer `false`. Nothing is written and nothing is queued. | [settle-effect.test.ts](../../packages/core/src/executors/settle-effect.test.ts): "an effect that is %s is not settled again: nothing is written and nothing is enqueued"; "a row that was settled while this settle waited is found settled under the lock: nothing is written" |
| E2 | `core.internal` | The app has no `core.effect` entity. | 500: the app has no `core.effect` entity. | none |
| E3 | `passed through` | The unit fails while it writes the record or queues the continuation. | The error of the unit, unchanged. The effect is not settled without a known continuation. | [settle-effect-continuation.test.ts](../../packages/core/src/executors/settle-effect-continuation.test.ts): "a %s error while a known continuation is enqueued is rethrown: the effect is not settled without it" |
| E4 | `continues` | The record is written, the continuation is queued or absent, and the input secrets are handled. | The answer `true`. The caller completes the job in the same unit. | [settle-effect-continuation.test.ts](../../packages/core/src/executors/settle-effect-continuation.test.ts): "a known effect hands its row to the continuation, and an effect the build no longer holds hands nothing" |

<!-- src: packages/core/src/executors/settle-effect.ts:52-124, packages/core/src/executors/settle-effect.test.ts:29, packages/core/src/executors/settle-effect.test.ts:55, packages/core/src/executors/settle-effect-continuation.test.ts:63, packages/core/src/executors/settle-effect-continuation.test.ts:78 -->

## Steps

- **S1** A second settle is recognised by the status, never by comparing outputs.
- **S2** The settle needs the effect entity of the core module.
- **S3** The row is read again under a lock, so a settle that read `requested` before another committed waits and then finds the settled row.
- **S4** The status is decided under the lock.
- **S5** The record is written as the system actor of `core.runtime`. It sets `status`, `attempts` and `settledAt`; a success also sets `output` and its SHA-256 digest, a failure sets the closed `error`.
- **S6** The registry decides, not the executor: a build that lost the executor but kept the type still hands the continuation over. A build without the command hands nothing.
- **S7** The continuation job is keyed by the effect id, so it is queued once however often the effect settles. It runs as the system principal of its own module.
- **S8** A failure of the unit propagates, so a known continuation is never dropped.
- **S9** An inline effect keeps its input secrets, because its command may repeat and compares them.
- **S10** The value keys of the input's secret members are destroyed. The keys of the output stay for the continuation.

<!-- src: packages/core/src/executors/settle-effect.ts:52-124, packages/core/src/effects/settled-effect-draft.ts:12-41, packages/core/src/executors/enqueue-continuation.ts:28-85 -->

## Settings and limits

- A continuation job is keyed by the effect id and kept on conflict, so one effect queues one continuation.

<!-- src: packages/core/src/executors/enqueue-continuation.ts:83 -->

## Where to go next

- [Explain a command and its effects](explain-a-command-and-its-effects.md): how the settled status shows in an explain trace.
- [End an effect attempt](end-an-effect-attempt.md): the normal settle after an attempt.
- [Run an effect deadline job](run-an-effect-deadline-job.md): the settle at a deadline.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
