# Complete an erasure receipt

<!-- page: template=flow-page/1 head=a1eff492 -->

The last step of an erasure completes the receipt of the erasure command and appends the change record the submitter watches.

<!-- src: packages/core/src/subjects/complete-erasure-receipt.ts:35-47 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Erase a subject](erase-a-subject.md).

A receipt is the stored answer of a command. This step runs in a unit of its own. The receipt row is locked first and its status read after the lock, so two workers on one erasure complete it once and append one change record.

<!-- src: packages/core/src/subjects/complete-erasure-receipt.ts:35-47 -->

## Diagram

```mermaid
flowchart TD
  START(["The last step of an erasure runs"])
  S1{"Unit is a tenant unit?"}
  S2{"App has the receipt entity?"}
  S3["Lock the receipt row"]
  S4{"Receipt exists?"}
  S5{"Receipt may still be completed?"}
  S6["Complete it, append the change record"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E4,E5 neutral
  class E1,E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The unit is not a tenant unit. | 500: "A receipt is completed in a tenant unit." | none |
| E2 | `core.internal` | The app has no `core.commandReceipt` entity. | 500: "the app has no core.commandReceipt entity". | none |
| E3 | `continues` | The receipt is gone: it expired, or a restore rewound the placement. | No answer is sent here; nothing is written and no receipt is made. | [complete-erasure-receipt.test.ts](../../packages/core/src/subjects/complete-erasure-receipt.test.ts): "a receipt that failed with core.unavailable or a lost lease is completed, one that failed another way is not, and a missing one is not made" |
| E4 | `continues` | The receipt is of another action, is already `completed`, or failed for another reason. | No answer is sent here; the receipt is left as it is and no second change record is appended. | [complete-erasure-receipt.test.ts](../../packages/core/src/subjects/complete-erasure-receipt.test.ts): "a receipt that is completed already, by the other worker, is left: no second change record"; [complete-erasure-receipt.test.ts](../../packages/core/src/subjects/complete-erasure-receipt.test.ts): "a receipt of another action under the same command id is left, accepted or failed with core.unavailable" |
| E5 | `continues` | The receipt is `accepted`, or failed with `core.unavailable` or a lost lease. | No answer is sent here; the receipt is `completed` with `{ streams }`, and a change record is appended. | [complete-erasure-receipt.test.ts](../../packages/core/src/subjects/complete-erasure-receipt.test.ts): "completing moves the expiry to the completion plus the action window" |

<!-- src: packages/core/src/subjects/complete-erasure-receipt.ts:55, packages/core/src/subjects/complete-erasure-receipt.ts:56-57, packages/core/src/subjects/complete-erasure-receipt.ts:64-65, packages/core/src/subjects/complete-erasure-receipt.ts:24-33, packages/core/src/subjects/complete-erasure-receipt.ts:66-94, packages/core/src/subjects/complete-erasure-receipt.test.ts:82, packages/core/src/subjects/complete-erasure-receipt.test.ts:88, packages/core/src/subjects/complete-erasure-receipt.test.ts:94, packages/core/src/subjects/complete-erasure-receipt.test.ts:109 -->

## Steps

- **S1** A receipt is completed in a tenant unit only.
- **S2** The entity is `core.commandReceipt`.
- **S3** The row is read with `forUpdate`, archived rows included, before its status is read.
- **S4** `receipts.get` reads the receipt by command id.
- **S5** A receipt may be completed when it is of `core.eraseSubject` and is `accepted`, or failed with `core.unavailable` (a ledger sink refused at the first step) or with the lost-lease error. Only a receipt stored before a dead job kept its receipt `accepted` carries that error: the job had lost its lease three times after the erasure was recorded, and today such a job ends `dead` with its receipt `accepted`. A `completed` receipt, or one that failed for another reason, is left. An erasure that was never recorded never reaches this step.
- **S6** The outcome is `{ ok: true, value: { streams }, effects: [] }`. The expiry moves to the completion time plus the action's idempotency window. The actor of the change record is the requester of the ledger record.

<!-- src: packages/core/src/subjects/complete-erasure-receipt.ts:55, packages/core/src/subjects/complete-erasure-receipt.ts:13, packages/core/src/subjects/complete-erasure-receipt.ts:58-63, packages/core/src/subjects/complete-erasure-receipt.ts:64, packages/core/src/subjects/complete-erasure-receipt.ts:15-33, packages/core/src/subjects/complete-erasure-receipt.ts:66-94 -->

## Settings and limits

- The receipt's expiry after completion is the completion time plus the action's idempotency window.

<!-- src: packages/core/src/subjects/complete-erasure-receipt.ts:66-71 -->

## Where to go next

- [Erase the principals of a subject](erase-the-principals-of-a-subject.md): the step before this one.
- [Erase a subject](erase-a-subject.md): every step of an erasure.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
