# Start an erasure

<!-- page: template=flow-page/1 head=a1eff492 -->

The job of an erasure command checks that it may start: it holds the accepted receipt, and the subject exists in its tenant.

<!-- src: packages/core/src/subjects/start-erasure.ts:20-39, packages/core/src/subjects/start-erasure.ts:40-117 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Erase a subject](erase-a-subject.md).

A job whose erasure is recorded in the control ledger already completes at once. Nothing else is looked at then, because the subject's keys may be gone.

<!-- src: packages/core/src/subjects/start-erasure.ts:20-24, packages/core/src/subjects/start-erasure.ts:59-63 -->

## Diagram

```mermaid
flowchart TD
  START(["A job of core.eraseSubject runs"])
  S1{"Job is a tenant command with an id?"}
  S2{"Reason is in the closed list?"}
  S3{"Erasure is recorded already?"}
  S4{"Accepted receipt of the erasure command?"}
  S5{"Subject is known in the tenant?"}
  S6{"Entity named under a caller-chosen id?"}
  S7[["Record an erasure"]]
  E1(["E1: core.internal 500"])
  E2(["E2: core.validation 422"])
  E3(["E3: succeeded"])
  E4(["E4: core.request_not_allowed 500"])
  E5(["E5: core.not_found 404"])
  E6(["E6: core.request_not_allowed 500"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"yes"| E6
  S6 -->|"no"| S7
  S7 --> E7
  click S7 href "record-an-erasure.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E7 neutral
  class E1,E2,E4,E5,E6 err
  class S7 link
```

Links in the diagram: [Record an erasure](record-an-erasure.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The job is not a command of one tenant, or has no command id. | 500: "An erasure runs as a command of one tenant." | `packages/core/src/subjects/start-erasure.ts:47-48` |
| E2 | `core.validation` | The reason is not one of `erasureReasons`. | 422: "The reason of an erasure is one of a closed list." | `packages/core/src/subjects/start-erasure.ts:50-51` |
| E3 | `succeeded` | The ledger holds the same tenant, command id and subject already. | No HTTP answer; the job completes and nothing is written. | [start-erasure.test.ts](../../packages/core/src/subjects/start-erasure.test.ts): "completes at once, before any receipt or key is looked at" |
| E4 | `core.request_not_allowed` | The command id has no `accepted` receipt of the erasure command. | 500 with details: "an erasure starts only from the accepted command it answers". The job fails without a retry. | [start-erasure.test.ts](../../packages/core/src/subjects/start-erasure.test.ts): "a job with no receipt fails without a retry and records nothing" |
| E5 | `core.not_found` | The subject has no key row, no reference, no shredded key and no owned row. | 404: "The subject does not exist." Nothing is written. | [start-erasure.test.ts](../../packages/core/src/subjects/start-erasure.test.ts): "an unknown subject is not_found even with the receipt" |
| E6 | `core.request_not_allowed` | The job names an entity and its command id does not start with `kernel:`. | 500 with the details of E4. | [start-erasure.test.ts](../../packages/core/src/subjects/start-erasure.test.ts): "a job that names an entity of a module under a command id a caller chose is refused" |
| E7 | `continues` | Every check passes. | No HTTP answer here; [Record an erasure](record-an-erasure.md) goes on. | [start-erasure.test.ts](../../packages/core/src/subjects/start-erasure.test.ts): "the accepted receipt lets it record the erasure and complete the job" |

<!-- src: packages/core/src/subjects/start-erasure.ts:47-49, packages/core/src/subjects/start-erasure.ts:50-52, packages/core/src/subjects/start-erasure.ts:60-63, packages/core/src/subjects/start-erasure.ts:100-105, packages/core/src/subjects/start-erasure.ts:106, packages/core/src/subjects/start-erasure.ts:111-116, packages/core/src/interpreter/refuse-request.ts:8-15, packages/core/src/subjects/start-erasure.test.ts:157, packages/core/src/subjects/start-erasure.test.ts:221, packages/core/src/subjects/start-erasure.test.ts:229, packages/core/src/subjects/start-erasure.test.ts:238, packages/core/src/subjects/start-erasure.test.ts:298 -->

## Steps

- **S1** Only a tenant command with a command id is an erasure; the id is the receipt's.
- **S2** The reason is checked again here, against `erasureReasons`.
- **S3** The check reads the ledger by tenant, command id and canonical subject, and runs before any receipt or key is read.
- **S4** The receipt must be `accepted` and of the action `core.eraseSubject`. Its expiry is not asked.
- **S5** The subject is known when it has a shredded key, a reference, an owned row (erased rows included) or a readable data key. A scope that cannot be read for the key leaves an accepted erasure known.
- **S6** Only a command id the kernel made, which starts with `kernel:`, may carry an entity.
- **S7** The record is written after admission.

<!-- src: packages/core/src/subjects/start-erasure.ts:45-49, packages/core/src/subjects/start-erasure.ts:50-52, packages/core/src/subjects/start-erasure.ts:59-63, packages/core/src/subjects/start-erasure.ts:65-99, packages/core/src/subjects/start-erasure.ts:107-116 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/subjects/start-erasure.ts:40-154 -->

## Where to go next

- [Record an erasure](record-an-erasure.md): admission and the ledger record.
- [Find the rows a subject owns](find-the-rows-a-subject-owns.md): the walk the known check makes.
- [Erase a subject](erase-a-subject.md): every step of an erasure.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
