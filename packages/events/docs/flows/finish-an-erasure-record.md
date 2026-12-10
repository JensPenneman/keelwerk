# Finish an erasure record

<!-- page: template=flow-page/1 head=a1eff492 -->

The erasure worker takes one erasure record from the control ledger and finishes it in this process, or leaves it to the process that serves the tenant.

<!-- src: packages/events/src/erasure/erasure.ts:68-125 -->

Reached from: [Events flows](README.md), [@keelwerk/events](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["The erasure worker takes a record"])
  S1{"Record already finished here?"}
  S2["Find the tenant's source and backend"]
  S3{"Tenant and backend served here?"}
  S4{"Directory knows the tenant?"}
  S5{"Completed at the tenant's epoch?"}
  S6[["Erase one subject"]]
  S7{"Erasure ended without error?"}
  S8{"Worker halted?"}
  E1(["E1: nothing to do"])
  E2(["E2: nothing to do"])
  E3(["E3: left for next run"])
  E4(["E4: done"])
  E5(["E5: done"])
  E6(["E6: stopped at shutdown"])
  E7(["E7: left for next run"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"no"| S4
  S3 -->|"yes"| S5
  S4 -->|"yes"| E2
  S4 -->|"no"| E3
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 --> S7
  S7 -->|"yes"| E5
  S7 -->|"no"| S8
  S8 -->|"yes"| E6
  S8 -->|"no"| E7
  click S6 href "erase-one-subject.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4,E5 ok
  class E1,E2,E3,E6,E7 neutral
  class S6 link
```

Links in the diagram: [Erase one subject](erase-one-subject.md).

## Endings

| End | Result                | When                                                                                                           | The caller receives                                                                                                        | Proved by                                                                                                                                                                                                                                                                                                                                                                                |
| --- | --------------------- | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do`       | This process already finished the record's erasure.                                                            | No HTTP answer. The record is not run again and does not count as finished in this pass.                                   | `packages/events/src/erasure/erasure.ts:74`                                                                                                                                                                                                                                                                                                                                              |
| E2  | `nothing to do`       | The tenant or its backend is not served here, and the directory knows the tenant.                              | No HTTP answer. A warning is logged; the record counts as finished here and is left to the process that serves the tenant. | [erasure-worker-targets.test.ts](../../test/erasure/erasure-worker-targets.test.ts): "a tenant of a placement this process does not open is left to the process that does: looked at once, never again"; [erasure-worker-targets.test.ts](../../test/erasure/erasure-worker-targets.test.ts): "a tenant whose backend this process does not serve is left to a process that serves both" |
| E3  | `left for next run`   | The tenant is not served here and the directory does not know it.                                              | No HTTP answer. One warning per record; the record stays in the retry set.                                                 | [erasure-worker-targets.test.ts](../../test/erasure/erasure-worker-targets.test.ts): "a tenant nobody knows stays in the retry set: the poll looks at it again, and it is warned about once"                                                                                                                                                                                             |
| E4  | `done`                | The ledger holds a completion at the tenant's current epoch, and no key of the subject was destroyed after it. | No HTTP answer. No step runs; the record counts as finished.                                                               | [run-erasure-completion.test.ts](../../test/erasure/run-erasure-completion.test.ts): "a new worker finds the erasure finished by its completion and runs no step, whatever the receipt"                                                                                                                                                                                                  |
| E5  | `done`                | The erasure steps end without error.                                                                           | No HTTP answer. The record counts as finished and leaves the retry set.                                                    | [run-erasure-completion.test.ts](../../test/erasure/run-erasure-completion.test.ts): "the control ledger ends with one completion of epoch 0 and no sink holds it"                                                                                                                                                                                                                       |
| E6  | `stopped at shutdown` | The worker stops or leaves service while the record runs.                                                      | No HTTP answer. Nothing is recorded; the next start pass finishes the record.                                              | [run-erasure-stop.test.ts](../../test/erasure/run-erasure-stop.test.ts): "between units writes nothing late: the stream that was not reached is not erased"                                                                                                                                                                                                                              |
| E7  | `left for next run`   | Finding the target, the epoch check or the erasure steps raise an error that is not a halt.                    | No HTTP answer. The record joins the retry set; the error is logged once per record.                                       | [run-erasure-completion.test.ts](../../test/erasure/run-erasure-completion.test.ts): "the run fails before the shred until the sink accepts the record again"                                                                                                                                                                                                                            |

<!-- src: packages/events/src/erasure/erasure.ts:74, packages/events/src/erasure/erasure.ts:77-99, packages/events/src/erasure/erasure.ts:100-112, packages/events/src/erasure/erasure.ts:113-125, packages/events/src/erasure/is-erasure-finished.ts:66-79, packages/events/test/erasure/erasure-worker-targets.test.ts:40, packages/events/test/erasure/erasure-worker-targets.test.ts:54, packages/events/test/erasure/erasure-worker-targets.test.ts:68, packages/events/test/erasure/run-erasure-completion.test.ts:44, packages/events/test/erasure/run-erasure-completion.test.ts:68, packages/events/test/erasure/run-erasure-completion.test.ts:195, packages/events/test/erasure/run-erasure-stop.test.ts:12 -->

## Steps

- **S1** The record's identity is its tenant, command id and subject. A record whose identity this process finished earlier is skipped.
- **S2** The worker looks for the tenant in each namespace it serves, archived tenants included, and then for the tenant's backend.
- **S3** A tenant of a placement this process does not open, or whose backend it does not open, belongs to another process.
- **S4** The directory, which holds archived tenants too, tells a tenant of another process from a tenant nobody knows.
- **S5** The ledger is asked for a completion at the tenant's current epoch. A key destroyed after the latest completion makes the record unfinished again.
- **S6** The steps of one erasure run with the worker's guard, so a stop ends them between units.
- **S7** The record's identity is added to the finished set and removed from the retry and logged sets.
- **S8** A halt leaves no trace; every other error goes to the retry set.

<!-- src: packages/events/src/erasure/erasure.ts:73-74, packages/events/src/erasure/erasure-target.ts:20-46, packages/events/src/erasure/erasure.ts:78-81, packages/events/src/erasure/is-erasure-finished.ts:44-79, packages/events/src/erasure/erasure.ts:101-107, packages/events/src/erasure/erasure.ts:109-112, packages/events/src/erasure/erasure.ts:114-124 -->

## Settings and limits

- `pageSize`: setting, integer at least `1`, default `100`; the rows one erasure step reads per page.

<!-- src: packages/events/src/erasure/erasure.ts:13-18, packages/events/src/erasure/erasure.ts:101-102 -->

## Where to go next

- [Erase one subject](erase-one-subject.md): the steps that shred keys and erase rows.
- [Events flows](README.md): every flow of this package.
- [@keelwerk/events](../../README.md): what the package adds and how to use it.
