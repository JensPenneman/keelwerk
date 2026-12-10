# Map a driver error of a unit

<!-- page: template=flow-page/1 head=a1eff492 -->

A driver error of a unit, a nested unit or a connection becomes the keelwerk error your code can act on, or passes through unchanged.

<!-- src: packages/adapter-postgres/src/map-postgres-error.ts:16-55 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Run a unit of work](run-a-unit-of-work.md).

## Diagram

```mermaid
flowchart TD
  START(["A driver error reaches the adapter"])
  S1{"SQLSTATE 23505?"}
  S2{"SQLSTATE 23503?"}
  S3{"SQLSTATE 40001?"}
  S4{"SQLSTATE 40P01?"}
  S5{"SQLSTATE 57014?"}
  S6{"Error is a lost connection?"}
  E1(["E1: core.conflict"])
  E2(["E2: core.reference_missing"])
  E3(["E3: thrown"])
  E4(["E4: thrown"])
  E5(["E5: core.timeout"])
  E6(["E6: core.unavailable"])
  E7(["E7: passed through"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 -->|"yes"| E5
  S5 -->|"no"| S6
  S6 -->|"yes"| E6
  S6 -->|"no"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4,E5,E6 err
  class E7 neutral
```

## Endings

| End | Result                   | When                                                                             | The caller receives                                                                                                       | Proved by                                                                                                                                                                                                                                                                                                                                                                                                                          |
| --- | ------------------------ | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.conflict`          | A statement breaks a unique constraint.                                          | Kind conflict, shown as 409 on HTTP: "A unique value is already taken."; `details` hold `unique` and the constraint name. | [errors.postgres.test.ts](../../test/errors.postgres.test.ts): "a unique violation is a conflict and rolls the unit back"                                                                                                                                                                                                                                                                                                          |
| E2  | `core.reference_missing` | A statement names a row that does not exist.                                     | Kind conflict, shown as 409; the driver error is its cause.                                                               | none                                                                                                                                                                                                                                                                                                                                                                                                                               |
| E3  | `thrown`                 | The server reports a serialisation failure.                                      | A `RetryableUnitError`, which the kernel retries, with the reason `serialization_failure`.                                | [errors.postgres.test.ts](../../test/errors.postgres.test.ts): "a serialization failure is a RetryableUnitError"                                                                                                                                                                                                                                                                                                                   |
| E4  | `thrown`                 | The server picks the unit as the victim of a deadlock.                           | A `RetryableUnitError`, which the kernel retries, with the reason `deadlock`.                                             | [errors.postgres.test.ts](../../test/errors.postgres.test.ts): "a deadlock is a RetryableUnitError for the unit PostgreSQL picks, and the other commits"                                                                                                                                                                                                                                                                           |
| E5  | `core.timeout`           | A statement runs over the unit's `statement_timeout`.                            | Kind unavailable, shown as 503; the server error is its cause.                                                            | [errors.postgres.test.ts](../../test/errors.postgres.test.ts): "a statement over the unit timeout is core.timeout, with the server error as its cause"                                                                                                                                                                                                                                                                             |
| E6  | `core.unavailable`       | The connection was lost, could not be opened, or no pool connection became free. | Kind unavailable, shown as 503, with a message that says which; the work after it began is not begun again.               | [connection-loss.postgres.test.ts](../../test/connection-loss.postgres.test.ts): "a connection in use between two statements that the server ends fails its unit with core.unavailable, and the next unit commits"; [connection-loss.postgres.test.ts](../../test/connection-loss.postgres.test.ts): "a unit that cannot get a connection because the pool is full fails with core.unavailable, without saying the server is gone" |
| E7  | `passed through`         | The error is none of the above, including an error your work throws.             | The same error, unchanged.                                                                                                | [errors.postgres.test.ts](../../test/errors.postgres.test.ts): "any other driver error passes through with its code"                                                                                                                                                                                                                                                                                                               |

<!-- src: packages/adapter-postgres/src/map-postgres-error.ts:25-53, packages/core/src/errors/unique-conflict.ts:8-16, packages/core/src/errors/core-error-codes.ts:45, packages/core/src/errors/core-error-codes.ts:156, packages/adapter-postgres/test/errors.postgres.test.ts:49, packages/adapter-postgres/test/errors.postgres.test.ts:83, packages/adapter-postgres/test/errors.postgres.test.ts:100, packages/adapter-postgres/test/errors.postgres.test.ts:123, packages/adapter-postgres/test/errors.postgres.test.ts:131, packages/adapter-postgres/test/connection-loss.postgres.test.ts:100, packages/adapter-postgres/test/connection-loss.postgres.test.ts:152 -->

## Steps

- **S1** A unique violation inside a savepoint is mapped there, so your code can catch it and the unit goes on.
- **S2** The check is on the SQLSTATE code the driver reports.
- **S3** A serialisation failure carries the reason `serialization_failure`.
- **S4** A deadlock carries the reason `deadlock`.
- **S5** The unit's `timeoutMs` sets `statement_timeout` for the transaction.
- **S6** A pool that is full gives the message "No database connection became free in time: every connection of the pool is in use."; any other lost connection gives "The database is unreachable: the connection was lost or could not be opened."

<!-- src: packages/adapter-postgres/src/run-postgres-session.ts:70-92, packages/adapter-postgres/test/errors.postgres.test.ts:67, packages/adapter-postgres/src/map-postgres-error.ts:23-36, packages/adapter-postgres/src/run-postgres-session.ts:39-40, packages/adapter-postgres/src/map-postgres-error.ts:44-53 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/adapter-postgres/src/map-postgres-error.ts:23-55 -->

## Where to go next

- [Run a unit of work](run-a-unit-of-work.md): the flow that raises these errors.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
