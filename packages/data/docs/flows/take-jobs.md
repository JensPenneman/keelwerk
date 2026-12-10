# Take jobs

<!-- page: template=flow-page/1 head=a1eff492 -->

A worker takes up to the requested number of jobs from a queue inside a unit; each taken job is marked running for that worker, with a lease.

<!-- src: packages/data/src/sql/sql-job-take.ts:93-187, packages/data/src/sql/sql-job-store.ts:240 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Complete a job](complete-a-job.md), [Enqueue a job](enqueue-a-job.md), [Poll the job wakes](poll-the-job-wakes.md), [Promote scheduled jobs](promote-scheduled-jobs.md), [Read queue stats](read-queue-stats.md), [Release jobs](release-jobs.md), [Renew job leases](renew-job-leases.md), [Wake a job reader](wake-a-job-reader.md).

## Diagram

```mermaid
flowchart TD
  START(["A worker takes jobs from a queue"])
  S1{"Reclaim found a group row missing?"}
  S2{"Any eligible job in the queue?"}
  S3["Pick candidate jobs and lock their groups"]
  S4{"A picked job's group row missing?"}
  S5["Admit candidates up to the limit"]
  S6{"Any job admitted?"}
  S7["Mark the admitted jobs running and advance lanes"]
  E1(["E1: core.internal 500"])
  E2(["E2: ok 200"])
  E3(["E3: core.internal 500"])
  E4(["E4: ok 200"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 --> S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E4,E5 ok
  class E1,E3 err
```

## Endings

| End | Result          | When                                                                                                                                               | The caller receives                                                                                                                                       | Proved by                                                                                                                                                       |
| --- | --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal` | An expired job names a group whose row is gone.                                                                                                    | 500, a `KeelwerkError` of kind `internal`: that names the job group, says it has no row and that the counts of its jobs would drift. The unit rolls back. | [pglite-job-take.test.ts](../../test/pglite-job-take.test.ts): "a take whose reclaim finds the group row of an expired job gone fails as internal"              |
| E2  | `ok`            | No job in the queue is eligible, the lanes of paused scopes not counted.                                                                           | The object `{ jobs: [], skippedLanes: 0 }`.                                                                                                               | `packages/testing/src/conformance/adapter/queue-pause-cases.ts:177-183`                                                                                         |
| E3  | `core.internal` | A picked job names a group whose row is gone.                                                                                                      | 500 with kind `internal`, with the same message as E1.                                                                                                    | [pglite-job-take.test.ts](../../test/pglite-job-take.test.ts): "a take whose pick finds the group row of an available job gone fails as internal"               |
| E4  | `ok`            | Eligible jobs exist, but none is admitted: their lanes are locked by another taker, or their groups are held by another unit or over their limits. | The object with an empty `jobs` list and the `skippedLanes` count.                                                                                        | none                                                                                                                                                            |
| E5  | `ok`            | Jobs are admitted.                                                                                                                                 | The object with the admitted jobs, each marked running for the worker with an attempt and a lease, and the `skippedLanes` count.                          | [pglite-job-take.test.ts](../../test/pglite-job-take.test.ts): "a take marks jobs running with worker, attempt and lease, and moves taken and the virtual time" |

<!-- src: packages/data/src/sql/sql-job-take.ts:104, packages/data/src/sql/sql-job-take.ts:106-111, packages/data/src/sql/sql-job-take.ts:63, packages/data/src/sql/sql-job-take.ts:113-130, packages/data/src/sql/sql-job-take.ts:133-150, packages/data/src/sql/sql-job-take.ts:166-168, packages/data/src/sql/sql-job-take.ts:169-186, packages/data/src/sql/sql-job-reclaim.ts:41-42, packages/data/src/sql/sql-job-take.ts:106-112, packages/data/src/sql/group-row-missing.ts:4-8, packages/data/test/pglite-job-take.test.ts:36, packages/data/test/pglite-job-take.test.ts:229, packages/data/test/pglite-job-take.test.ts:239, packages/testing/src/conformance/adapter/queue-pause-cases.ts:177-183 -->

## Steps

- **S1** The take first reclaims expired leases, so their jobs can be taken again; an expired job whose group row is missing ends the take with `core.internal`.
- **S2** The take counts the eligible jobs of the queue. Lanes of the scopes in `pausedScopes` count as lanes without work. With none eligible, it answers at once with an empty list and `skippedLanes` 0.
- **S3** The pick selects candidate jobs fairly across lanes, and locks the group rows of the candidates.
- **S4** A candidate whose group row is gone ends the take with `core.internal`.
- **S5** Candidates are admitted in order until `limit` is reached. A job whose group is blocked, at its concurrency or out of tokens is skipped and stays `available`; so does one whose group row another unit holds.
- **S6** With no admitted job, the take answers with an empty list and `skippedLanes`: the lanes that were eligible but locked by another taker, plus the lanes whose group row is held.
- **S7** The admitted jobs are marked running for the worker, with the lease end, and the lanes advance by the work taken.

<!-- src: packages/data/src/sql/sql-job-take.ts:104, packages/data/src/sql/sql-job-take.ts:106-111, packages/data/src/sql/sql-job-take.ts:114-130, packages/data/src/sql/sql-job-take.ts:133-150, packages/data/src/sql/sql-job-take.ts:166-186, packages/data/src/sql/sql-job-take.ts:63, packages/data/src/sql/sql-job-take.ts:106-111, packages/data/src/sql/postgres/take-bounds-statement.ts:4-28, packages/data/src/memory/memory-job-take.ts:55-66 -->

## Settings and limits

- At most `limit` jobs per take, a request member.
- `lanes`: request member, the number of lanes the take serves; `limit` when absent.
- `leaseMs`: request member, the lease of each taken job in milliseconds.
- `pausedScopes`: request member, optional, the scope ids whose lanes the take leaves out, however many; absent or empty pauses nothing. A paused lane is not taken, not counted in `skippedLanes` and does not set the virtual-time floor.

<!-- src: packages/data/src/sql/sql-job-take.ts:70-77, packages/data/src/sql/sql-job-take.ts:113, packages/data/src/sql/sql-job-take.ts:133-135, packages/data/src/sql/sql-job-take.ts:169-178, packages/core/src/storage/job-store.ts:84-89, packages/data/src/sql/sql-job-take.ts:78, packages/data/src/sql/sql-job-take.ts:106, packages/data/src/memory/memory-job-take.ts:55 -->

## Where to go next

- [Enqueue a job](enqueue-a-job.md): a job enters the queue this flow takes from.
- [Complete a job](complete-a-job.md): a worker ends a job it took.
- [Renew job leases](renew-job-leases.md): a worker keeps its lease alive.
- [Release jobs](release-jobs.md): a worker gives taken jobs back.
- [Promote scheduled jobs](promote-scheduled-jobs.md): due scheduled jobs become takeable.
- [Wake a job reader](wake-a-job-reader.md): a worker learns that jobs are takeable.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
