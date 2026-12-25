# Erase a subject

<!-- page: template=flow-page/1 head=a1eff492 -->

An erasure destroys the keys of a data subject, erases the streams that hold the subject's values, purges the principals and effects, and completes the receipt.

<!-- src: packages/core/src/subjects/erasure-step.ts:1-17, packages/events/src/erasure/run-erasure.ts:63-85 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

An erasure runs in steps, and each step is idempotent: the record stays in the ledger, so a crash after any step is repaired by running the record again. The steps are named by `ErasureStep`: `ledger`, `reach`, `shred`, `tombstones`, `streams`, `principals`, `flags`, `receipt` and `completed`. The runner is `runErasure` of the events package; the core holds the parts it calls.

<!-- src: packages/core/src/subjects/erasure-step.ts:8-17, packages/events/src/erasure/run-erasure.ts:63-85 -->

## Diagram

```mermaid
flowchart TD
  START(["An erasure job is taken"])
  S1[["Start an erasure"]]
  S2[["Reach an erasure"]]
  S3["Destroy the subject keys, record tombstones"]
  S4{"Stream is an effect?"}
  S5[["Erase an effect"]]
  S6[["Erase a stream"]]
  S7[["Erase the principals of a subject"]]
  S8[["Scrub the flag principals"]]
  S9[["Complete an erasure receipt"]]
  E1(["E1: succeeded"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S7
  S6 --> S7
  S7 --> S8
  S8 --> S9
  S9 --> E1
  click S1 href "start-an-erasure.md"
  click S2 href "reach-an-erasure.md"
  click S5 href "erase-an-effect.md"
  click S6 href "erase-a-stream.md"
  click S7 href "erase-the-principals-of-a-subject.md"
  click S8 href "scrub-the-flag-principals.md"
  click S9 href "complete-an-erasure-receipt.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class S1,S2,S5,S6,S7,S8,S9 link
```

Links in the diagram: [Start an erasure](start-an-erasure.md), [Reach an erasure](reach-an-erasure.md), [Erase an effect](erase-an-effect.md), [Erase a stream](erase-a-stream.md), [Erase the principals of a subject](erase-the-principals-of-a-subject.md), [Scrub the flag principals](scrub-the-flag-principals.md), [Complete an erasure receipt](complete-an-erasure-receipt.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `succeeded` | Every step has committed and the receipt is complete. | No HTTP answer is sent. The receipt of the erasure command reads `completed` with the number of erased streams. | [complete-erasure-receipt.test.ts](../../packages/core/src/subjects/complete-erasure-receipt.test.ts): "completing moves the expiry to the completion plus the action window" |

<!-- src: packages/events/src/erasure/run-erasure.ts:382-388, packages/core/src/subjects/complete-erasure-receipt.ts:66-71, packages/core/src/subjects/complete-erasure-receipt.test.ts:82 -->

## Steps

- **S1** The job of the command `core.eraseSubject` checks itself and writes the erasure to the ledger. The runner then writes the record to every ledger sink again and fails until each has taken it (`ledger`).
- **S2** `reachErasure` requests the erasure of pending rows that name the subject's addresses, while the keys that open the addresses are still there (`reach`).
- **S3** The subject's data keys are destroyed and committed (`shred`); then every tombstone goes to the control ledger and every sink (`tombstones`).
- **S4** Each stream the subject holds, found by its references and by the rows it owns, is erased in a writing unit of its own (`streams`).
- **S5** An effect that names the subject is settled and its secret keys are destroyed.
- **S6** A stream gets an `erased` event; its value keys are destroyed if the subject owns it.
- **S7** Receipts, jobs, tickets, keys and rate buckets of the principals are purged (`principals`): of the subject, and of its rows whose entity names a principal resolver.
- **S8** The subject is removed from the principals of flag rules (`flags`).
- **S9** The receipt of the erasure command is completed (`receipt`), and a completion record follows in the control ledger (`completed`).

<!-- src: packages/events/src/erasure/run-erasure.ts:153-166, packages/events/src/erasure/run-erasure.ts:204-205, packages/events/src/erasure/run-erasure.ts:207-216, packages/events/src/erasure/run-erasure.ts:237-280, packages/events/src/erasure/run-erasure.ts:365-373, packages/events/src/erasure/run-erasure.ts:382-383, packages/events/src/erasure/run-erasure.ts:385-409 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/subjects/erasure-step.ts:8-17 -->

## Where to go next

- [Start an erasure](start-an-erasure.md): the checks of the job.
- [Record an erasure](record-an-erasure.md): the ledger record, written after admission.
- [Erase a stream](erase-a-stream.md): one stream of the subject.
- [Erase an effect](erase-an-effect.md): an effect that names the subject.
- [Erase the principals of a subject](erase-the-principals-of-a-subject.md): receipts, jobs, tickets and buckets.
- [Complete an erasure receipt](complete-an-erasure-receipt.md): the last step.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
