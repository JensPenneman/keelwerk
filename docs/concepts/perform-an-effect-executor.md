# Perform an effect executor

<!-- page: template=flow-page/1 head=a1eff492 -->

The executor of an effect runs outside any unit with its decoded input; keelwerk races it against the job's abort and checks its answer.

<!-- src: packages/core/src/executors/perform-executor.ts:31-117 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Run an effect job](run-an-effect-job.md), [Open the input of an effect attempt](open-the-input-of-an-effect-attempt.md).

This part follows [Open the input of an effect attempt](open-the-input-of-an-effect-attempt.md). It hands the result to [End an effect attempt](end-an-effect-attempt.md).

## Diagram

```mermaid
flowchart TD
  START(["An attempt began and holds its input"])
  S1{"Executor and effect type known?"}
  S2{"Job signal already aborted?"}
  S3["Build the executor context"]
  S4["Call the executor, race it with abort"]
  S5{"Executor threw or abort won?"}
  S6["Validate the answer against the output shape"]
  S7{"Validation threw?"}
  S8{"Answer has issues?"}
  E1(["E1: core.internal 500"])
  E2(["E2: passed through"])
  E3(["E3: passed through"])
  E4(["E4: passed through"])
  E5(["E5: core.internal 500"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 --> S4
  S4 --> S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 --> S7
  S7 -->|"yes"| E4
  S7 -->|"no"| S8
  S8 -->|"yes"| E5
  S8 -->|"no"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3,E4,E6 neutral
  class E1,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The build holds no executor or no effect type for the job. | A failed result with `core.internal`: "No executor performs this effect." The executor is not called. | `packages/core/src/executors/perform-executor.ts:43-44` |
| E2 | `passed through` | The job's signal is aborted before the call. | A failed result with the abort reason, marked `unrun`. The executor is not called. | [perform-executor.test.ts](../../packages/core/src/executors/perform-executor.test.ts): "never calls the executor when the job signal has already aborted" |
| E3 | `passed through` | The executor throws, or the abort of the job wins the race. | A failed result with the thrown error, or with the abort reason when the job aborted. It carries no `acted` mark. | [perform-executor.test.ts](../../packages/core/src/executors/perform-executor.test.ts): "an error the executor throws is no failure after the destination acted" |
| E4 | `passed through` | The check of the answer against the output shape throws. | A failed result with that error, marked `acted`: the destination may have acted. | `packages/core/src/executors/perform-executor.ts:112-113` |
| E5 | `core.internal` | The answer has issues against the output shape. | A failed result with `core.internal`: "The executor answered an output that does not match the effect." It is marked `acted`. | [perform-executor.test.ts](../../packages/core/src/executors/perform-executor.test.ts): "an answer that does not fit the output shape is a failure after the destination acted" |
| E6 | `continues` | The answer fits the output shape. | An ok result with the checked output; an empty answer counts as an empty output. | `packages/core/src/executors/perform-executor.ts:111` |

<!-- src: packages/core/src/executors/perform-executor.ts:43-46, packages/core/src/executors/perform-executor.ts:95-113, packages/core/src/executors/perform-executor.test.ts:62, packages/core/src/executors/perform-executor.test.ts:142, packages/core/src/executors/perform-executor.test.ts:150 -->

## Steps

- **S1** The effect type comes from the build's registry, found through the executor that the job names.
- **S2** An aborted job never starts the executor: the attempt is `unrun`, so no destination was reached.
- **S3** The executor context holds the module settings, a way to reveal the secrets of the input, a fetch that checks every destination, the log, the trace span and a signal that ends with the attempt. The context has no blob access.
- **S4** A rejection after the attempt ended is logged once as a warning, with its code and never its text. A fetch or a reveal after the attempt ended is refused.
- **S5** The abort of the job wins the race; its reason is then the error, whatever the executor threw.
- **S6** The answer is checked against the output shape of the effect. A missing answer counts as `{}`.
- **S7** A check that throws leaves the outcome unknown, so the result is marked `acted`.
- **S8** An answer that breaks the output shape is a failure after the destination acted, because the executor already returned.

<!-- src: packages/core/src/executors/perform-executor.ts:43-117, packages/core/src/executors/executor-context-of.ts:11-16, packages/core/src/executors/perform-executor.test.ts:78, packages/core/src/executors/perform-executor.test.ts:122 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/executors/perform-executor.ts:31-117 -->

## Where to go next

- [End an effect attempt](end-an-effect-attempt.md): what the result becomes.
- [Run an effect job](run-an-effect-job.md): the abort and the unrun attempt.
- [Open the input of an effect attempt](open-the-input-of-an-effect-attempt.md): the input of the executor.
- [Fetch from an executor](fetch-from-an-executor.md): the checked fetch of the context.
- [Reveal a secret in an executor](reveal-a-secret-in-an-executor.md): the reveal of the context.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
