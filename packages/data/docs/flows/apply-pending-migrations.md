# Apply pending migrations

<!-- page: template=flow-page/1 head=a1eff492 -->

A tool applies the pending files of the active tracks to a namespace in run order, under the namespace lock, and answers what it applied and what it left.

<!-- src: packages/data/src/migrations/apply-pending.ts:53-91 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Check migration history](check-migration-history.md), [Load migrations](load-migrations.md), [Order tracks](order-tracks.md), [Plan a track](plan-a-track.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool applies pending migrations"])
  S1["Take the namespace lock"]
  S2{"History matches the files?"}
  S3{"A pending file remains?"}
  S4{"Blocked or contract step without flag?"}
  S5["Defer the file and its followers"]
  S6{"Contract gate lets the file pass?"}
  S7["Apply the file"]
  S8{"The apply succeeds?"}
  E1(["E1: core.conflict 409"])
  E2(["E2: core.rollout_not_finalized 409"])
  E3(["E3: passed through"])
  E4(["E4: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E4
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S3
  S6 -->|"blocked"| E2
  S6 -->|"passes"| S7
  S7 --> S8
  S8 -->|"no"| E3
  S8 -->|"yes"| S3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result                       | When                                                          | The caller receives                                                                                                                                                     | Proved by                                                                                                                                                                                                                                                                                              |
| --- | ---------------------------- | ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.conflict`              | An applied file has another checksum, or its file is gone.    | 409, a `KeelwerkError` of kind `conflict`: "migration drift:" and one line for each file, such as "changed after it was applied" or "was applied but its file is gone". | [history-and-contract.test.ts](../../test/migrations/history-and-contract.test.ts): "a changed applied file is drift"                                                                                                                                                                                  |
| E2  | `core.rollout_not_finalized` | A contract file is due and a live process runs another build. | 409, a `KeelwerkError` of kind `conflict`: contract steps wait until every live process runs this build.                                                                | `packages/data/src/migrations/apply-pending.ts:11-17`                                                                                                                                                                                                                                                  |
| E3  | `passed through`             | The history read, the lock or the apply of a file fails.      | The error, as it is; files applied before it stay applied.                                                                                                              | `packages/data/src/migrations/apply-pending.ts:85`                                                                                                                                                                                                                                                     |
| E4  | `ok`                         | No pending file remains.                                      | The object `{ applied, deferred }`: the track and id of each file applied, and of each file left for the contract flag.                                                 | [history-and-contract.test.ts](../../test/migrations/history-and-contract.test.ts): "contract steps wait for the flag and for every live process to run this build"; [apply-and-introspect.test.ts](../../test/migrations/apply-and-introspect.test.ts): "applies every track in order and records it" |

<!-- src: packages/data/src/migrations/apply-pending.ts:11-17, packages/data/src/migrations/apply-pending.ts:59-90, packages/data/test/migrations/history-and-contract.test.ts:100, packages/data/test/migrations/history-and-contract.test.ts:120, packages/data/test/migrations/apply-and-introspect.test.ts:35 -->

## Steps

- **S1** The caller holds no lock; the schema operations' `lock` holds the namespace's until the call ends.
- **S2** `checkMigrationHistory` compares the history with the files of the active tracks. Rows of tracks that are not given are not checked.
- **S3** Tracks are taken in the run order given, and the files of each in id order. A file whose id is in the history is skipped.
- **S4** A file counts as a contract file when it holds a contract step. Without a `contract` option it waits, and so does every file after it in its track.
- **S5** The deferred files are listed in the answer.
- **S6** With a `contract` option the gate reads the build ids of the live processes once per run; any other build than the applier's blocks the file.
- **S7** A file older than the newest applied file of its track is applied with a warning through `warn`. The schema operations apply it.
- **S8** A failure ends the call; the earlier files stay applied.

<!-- src: packages/data/src/migrations/apply-pending.ts:59-90 -->

## Settings and limits

- `contract`: option, the gate for contract files: the applier's `buildId` and a function that lists the live build ids; absent, contract files wait.
- `warn`: option, receives the message for a file older than an applied one.

<!-- src: packages/data/src/migrations/apply-pending.ts:21-37 -->

## Where to go next

- [Apply a migration file](apply-a-migration-file.md): the apply each file goes through.
- [Check migration history](check-migration-history.md): the drift check at the start.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
