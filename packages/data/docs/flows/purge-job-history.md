# Purge job history

<!-- page: template=flow-page/1 head=a1eff492 -->

A retention pass deletes up to a limit of the job history rows older than a time and learns whether more remain.

<!-- src: packages/data/src/sql/sql-job-purge-history.ts:12-31 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A retention pass purges job history"])
  S1{"Unit is writable?"}
  S2{"Limit is 1 to 100000?"}
  S3{"Unit scope is not namespace?"}
  S4["Delete rows, read the rest"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.malformed_request 400"])
  E3(["E3: core.internal 500"])
  E4(["E4: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result                   | When                                              | The caller receives                                                                                     | Proved by                                                                                                |
| --- | ------------------------ | ------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| E1  | `core.internal`          | The unit is read-only.                            | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write".                             | `packages/data/src/sql/sql-job-purge-history.ts:17`, `packages/data/src/sql/sql-unit-context.ts:114-116` |
| E2  | `core.malformed_request` | The limit is not a whole number from 1 to 100000. | 400, a `KeelwerkError` of kind `validation`: "the limit of a purge is a whole number from 1 to 100000". | `packages/data/src/sql/check-purge-limit.ts:4-8`                                                         |
| E3  | `core.internal`          | The unit has namespace scope.                     | 500, a `KeelwerkError` of kind `internal`: "a namespace-scope unit has no job history to purge".        | `packages/data/src/sql/sql-job-purge-history.ts:19-21`                                                   |
| E4  | `ok`                     | The delete and the read of what is left ran.      | The object `{ removed, more }`: the number of rows deleted and whether older rows remain.               | `packages/data/src/sql/sql-job-purge-history.ts:22-30`                                                   |

<!-- src: packages/data/src/sql/sql-job-purge-history.ts:17-30, packages/data/src/sql/check-purge-limit.ts:4-8 -->

## Steps

- **S1** The write check comes first.
- **S2** The limit must be an integer from 1 to 100000.
- **S3** A namespace-scope unit has no scope id, so it holds no history.
- **S4** The delete takes at most `limit` rows finished before the given time. A second read tells whether such rows remain, since another pass may have deleted rows meanwhile.

<!-- src: packages/data/src/sql/sql-job-purge-history.ts:17-30, packages/data/src/sql/check-purge-limit.ts:4-8 -->

## Settings and limits

- `limit`: argument of the call, a whole number from `1` to `100000`.

<!-- src: packages/data/src/sql/check-purge-limit.ts:4-8 -->

## Where to go next

- [Complete a job](complete-a-job.md): a completion writes the history rows this flow deletes.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
