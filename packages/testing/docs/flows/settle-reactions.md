# Settle reactions

<!-- page: template=flow-page/1 head=a1eff492 -->

A test waits until asynchronous reactions and jobs have run, and reads what they wrote.

<!-- src: packages/testing/src/harness/settle-reactions.ts:3-21 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls settleReactions"])
  S1{"Do dispatch and drain succeed?"}
  S2{"Did the round dispatch and run nothing?"}
  S3{"Are 40 rounds used up?"}
  E1(["E1: ok"])
  E2(["E2: refused at set-up"])
  E3(["E3: passed through"])
  START --> S1
  S1 -->|"no"| E3
  S1 -->|"yes"| S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2,E3 err
```

## Endings

| End | Result              | When                                               | The caller receives                                      | Proved by                                                |
| --- | ------------------- | -------------------------------------------------- | -------------------------------------------------------- | -------------------------------------------------------- |
| E1  | `ok`                | A round dispatches no reaction and runs no job.    | `settleReactions` resolves with no value.                | `packages/testing/src/harness/settle-reactions.ts:18`    |
| E2  | `refused at set-up` | Rounds go on and the fortieth ends with work done. | An `Error`: "the reactions did not settle in 40 rounds". | `packages/testing/src/harness/settle-reactions.ts:20`    |
| E3  | `passed through`    | The dispatcher or the drain rejects.               | The rejection, unchanged.                                | `packages/testing/src/harness/settle-reactions.ts:16-17` |

<!-- src: packages/testing/src/harness/settle-reactions.ts:15-20, packages/testing/src/harness/settle-reactions.test.ts:16, packages/testing/src/harness/settle-reactions.test.ts:22 -->

## Steps

- **S1** One round waits for the reaction dispatcher to settle and then drains the jobs. The drain gives the guarantee of `drainJobs` of the runtime.
- **S2** A job made takeable while a drain runs is run by the next round, which every round that ran a job gets. A round with no dispatch and no job is rest.
- **S3** Under fake timers the wait does not settle where the dispatcher finds work, because it takes its turns with `setImmediate`; keep that timer real around it.

<!-- src: packages/testing/src/harness/settle-reactions.ts:3-20 -->

## Settings and limits

- At most `40` rounds; the next round after them throws.

<!-- src: packages/testing/src/harness/settle-reactions.ts:1, packages/testing/src/harness/settle-reactions.ts:20 -->

## Where to go next

- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
