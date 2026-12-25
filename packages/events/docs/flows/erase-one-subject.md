# Erase one subject

<!-- page: template=flow-page/1 head=a1eff492 -->

The erasure worker runs the steps of one erasure record: it destroys the subject's keys, erases the rows that hold them and appends the completion to the control ledger.

<!-- src: packages/events/src/erasure/run-erasure.ts:89-410 -->

Reached from: [Events flows](README.md), [@keelwerk/events](../../README.md), [Finish an erasure record](finish-an-erasure-record.md).

## Diagram

```mermaid
flowchart TD
  START(["The erasure worker runs a record"])
  S1{"Every ledger sink takes the record?"}
  S2{"Worker halted?"}
  S3["Read the tombstones of earlier runs"]
  S4["Reach, shred keys, record tombstones"]
  S5["Erase owned and referenced rows"]
  S6{"Every key has a tombstone?"}
  S7["Purge principals, scrub flags, settle receipt"]
  S8{"No step raised an error?"}
  S9{"Worker halted?"}
  S10["Append the completion record"]
  E1(["E1: core.unavailable"])
  E2(["E2: core.unavailable"])
  E3(["E3: stopped at shutdown"])
  E4(["E4: done"])
  E5(["E5: passed through"])
  START --> S1
  S1 -->|"no"| S2
  S1 -->|"yes"| S3
  S2 -->|"yes"| E3
  S2 -->|"no"| E1
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 -->|"no"| E2
  S6 -->|"yes"| S7
  S7 --> S8
  S8 -->|"no"| S9
  S8 -->|"yes"| S10
  S9 -->|"yes"| E3
  S9 -->|"no"| E5
  S10 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2 err
  class E3,E5 neutral
```

## Endings

| End | Result                | When                                                                               | The caller receives                                                                                                              | Proved by                                                                                                                                                                                                                                                                                                                          |
| --- | --------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable`    | A ledger sink refuses the erasure record.                                          | No HTTP answer. The error "A ledger sink refused the erasure record." goes to the worker, which retries the record.              | [run-erasure-completion.test.ts](../../test/erasure/run-erasure-completion.test.ts): "the run fails before the shred until the sink accepts the record again"                                                                                                                                                                      |
| E2  | `core.unavailable`    | A repeat of a unit records no new key tombstone.                                   | No HTTP answer. The error "A repeat of the erasure recorded no new key tombstone." goes to the worker, which retries the record. | [until-tombstoned.test.ts](../../test/erasure/until-tombstoned.test.ts): "a repeat that records no tombstone ends with an error"                                                                                                                                                                                                   |
| E3  | `stopped at shutdown` | The worker stops or leaves service while a step runs.                              | No HTTP answer. A unit in flight rolls back and nothing late is written; the next start pass runs the record again.              | [run-erasure-stop.test.ts](../../test/erasure/run-erasure-stop.test.ts): "between units writes nothing late: the stream that was not reached is not erased"; [run-erasure-stop.test.ts](../../test/erasure/run-erasure-stop.test.ts): "inside a writing unit commits nothing: the unit rolls back and refuses what it still sends" |
| E4  | `done`                | Every step ends and the completion record is appended.                             | No HTTP answer. The control ledger holds one `erasureCompleted` record at the tenant's epoch.                                    | [run-erasure-completion.test.ts](../../test/erasure/run-erasure-completion.test.ts): "the control ledger ends with one completion of epoch 0 and no sink holds it"                                                                                                                                                                 |
| E5  | `passed through`      | A step of keelwerk's core that this flow calls raises an error that is not a halt. | No HTTP answer. The error reaches [Finish an erasure record](finish-an-erasure-record.md) unchanged.                             | `packages/events/src/erasure/erasure.ts:113-123`                                                                                                                                                                                                                                                                                   |

<!-- src: packages/events/src/erasure/run-erasure.ts:158-165, packages/events/src/erasure/until-tombstoned.ts:47-51, packages/events/src/erasure/run-erasure.ts:401-409, packages/events/src/erasure/erasure.ts:113-123, packages/events/src/erasure/erasure.ts:57-58, packages/events/test/erasure/run-erasure-completion.test.ts:195, packages/events/test/erasure/until-tombstoned.test.ts:25, packages/events/test/erasure/run-erasure-stop.test.ts:12, packages/events/test/erasure/run-erasure-stop.test.ts:33, packages/events/test/erasure/run-erasure-completion.test.ts:44 -->

## Steps

- **S1** Each ledger sink appends the record, so every sink holds it before any key is destroyed. A halt is thrown on; any other refusal is `core.unavailable`.
- **S2** The worker's guard rejects work once the worker stops. A halt stops the record at the step it reaches.
- **S3** The control ledger lists the key tombstones that earlier runs of this erasure recorded. Keys with the record's command id are the ones this erasure owns.
- **S4** Rows that name the subject's addresses are requested for erasure. The subject's keys are destroyed in one unit; each tombstone goes to the control ledger and every sink.
- **S5** Rows are erased in three passes of `pageSize` rows: rows named by this erasure's own keys, rows that reference the subject, and owned rows without personal values.
- **S6** A unit that meets a key without a tombstone rolls back. The tombstones are recorded outside the unit and the unit runs again.
- **S7** The subject's principals and the principals of erased rows are purged. A row stands for a principal when its entity names a principal resolver as its `principal`. Then the flags are scrubbed, the receipt is completed and the scope marks are raised.
- **S8** Errors of these core steps pass on unchanged.
- **S9** A halt ends the record; the next start pass runs it again.
- **S10** The completion carries the tenant, command id, canonical subject, epoch and time of recording.

<!-- src: packages/events/src/erasure/run-erasure.ts:158-166, packages/events/src/erasure/erasure.ts:57-64, packages/events/src/erasure/run-erasure.ts:168-194, packages/events/src/erasure/run-erasure.ts:196-216, packages/events/src/erasure/run-erasure.ts:289-326, packages/events/src/erasure/until-tombstoned.ts:27-53, packages/events/src/erasure/run-erasure.ts:328-400, packages/events/src/erasure/erasure.ts:113-124, packages/events/src/erasure/run-erasure.ts:401-409 -->

## Settings and limits

- `pageSize`: setting, integer at least `1`, default `100`; the rows one erasure page reads.

<!-- src: packages/events/src/erasure/erasure.ts:13-18, packages/events/src/erasure/erasure.ts:35 -->

## Where to go next

- [Finish an erasure record](finish-an-erasure-record.md): the flow that calls these steps.
- [Events flows](README.md): every flow of this package.
- [@keelwerk/events](../../README.md): what the package adds and how to use it.
