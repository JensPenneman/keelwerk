# Run a unit of work

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller runs work as one transaction in one scope; it commits as a whole, or rolls back and the caller gets the error.

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:190-191, packages/adapter-postgres/src/postgres-unit.ts:44-57, packages/adapter-postgres/src/run-postgres-session.ts:18-27 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Check the server and the role](check-the-server-and-the-role.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller runs a unit of work"])
  S1{"Adapter connected?"}
  S2{"Signal already aborted?"}
  S3["Open the transaction and set the scope"]
  S4{"Connection lost before the work?"}
  S5{"Retries left?"}
  S6["Run the work"]
  S7{"Work and commit succeed?"}
  S8[["Map a driver error of a unit"]]
  S9["Run the afterCommit callbacks"]
  E1(["E1: core.unavailable 503"])
  E2(["E2: passed through"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: continues"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"no"| S6
  S4 -->|"yes"| S5
  S5 -->|"yes"| S3
  S5 -->|"no"| E3
  S6 --> S7
  S7 -->|"no"| S8
  S7 -->|"yes"| S9
  S8 --> E4
  S9 --> E5
  click S8 href "map-a-driver-error-of-a-unit.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E3 err
  class E2,E4 neutral
  class S8 link
```

Links in the diagram: [Map a driver error of a unit](map-a-driver-error-of-a-unit.md).

## Endings

| End | Result             | When                                                                                              | The caller receives                                                                                                 | Proved by                                                                                                                                                         |
| --- | ------------------ | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable` | The adapter is not connected, or is closed.                                                       | A thrown error: "the postgres adapter is not connected".                                                            | [errors.postgres.test.ts](../../test/errors.postgres.test.ts): "a closed adapter is unavailable and unhealthy"                                                    |
| E2  | `passed through`   | The caller's signal is aborted before the unit starts.                                            | The signal's reason, thrown; nothing is sent to the database.                                                       | [units.postgres.test.ts](../../test/units.postgres.test.ts): "an aborted signal refuses the unit before it starts"                                                |
| E3  | `core.unavailable` | Every connection tried is lost before the work began, once for each connection the pool can hold. | A thrown error: "The database is unreachable: the connection was lost or could not be opened."; the work never ran. | [run-postgres-session.test.ts](../../test/run-postgres-session.test.ts): "gives up with core.unavailable after poolMax more connections, and never runs the work" |
| E4  | `continues`        | The work, the probe or the commit fails.                                                          | The transaction is rolled back and the error goes to the next page.                                                 | [savepoints.postgres.test.ts](../../test/savepoints.postgres.test.ts): "a thrown error rolls the unit back and propagates unchanged"                              |
| E5  | `ok`               | The work returns and the transaction commits.                                                     | No HTTP answer; the work's return value, after the `afterCommit` callbacks ran.                                     | [savepoints.postgres.test.ts](../../test/savepoints.postgres.test.ts): "afterCommit runs once, after the commit, and never after a rollback"                      |

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:79-81, packages/adapter-postgres/src/run-postgres-session.ts:32-34, packages/adapter-postgres/src/run-postgres-session.ts:116-136, packages/adapter-postgres/test/errors.postgres.test.ts:159, packages/adapter-postgres/test/units.postgres.test.ts:224, packages/adapter-postgres/test/run-postgres-session.test.ts:67, packages/adapter-postgres/test/savepoints.postgres.test.ts:40, packages/adapter-postgres/test/savepoints.postgres.test.ts:54 -->

## Steps

- **S1** A unit needs a connected adapter.
- **S2** The check runs before any statement.
- **S3** Commands run at `READ COMMITTED`; queries run at `REPEATABLE READ READ ONLY`. The unit's `isolation` and `timeoutMs` options apply to this transaction only.
- **S4** A connection the server ended while idle shows at the first statement, before any work ran.
- **S5** The unit begins again on another connection, at most as many more times as the pool holds connections.
- **S6** The work runs inside a trace span `keelwerk.unit`. After it settles, the unit's statements stop reaching the connection.
- **S7** An abort during the work, a statement error swallowed outside a savepoint, or a failing commit all roll the transaction back. A nested unit is a savepoint.
- **S8** A driver error of a failed statement or commit becomes a keelwerk error; see [Map a driver error of a unit](map-a-driver-error-of-a-unit.md).
- **S9** A callback that throws is logged and does not change the result. After a commit that appended events or readied jobs, the adapter sends wake-ups.

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:79-81, packages/adapter-postgres/src/run-postgres-session.ts:32-41, packages/adapter-postgres/test/units.postgres.test.ts:112, packages/adapter-postgres/test/units.postgres.test.ts:128, packages/adapter-postgres/test/units.postgres.test.ts:150, packages/adapter-postgres/src/run-postgres-session.ts:44-47, packages/adapter-postgres/src/run-postgres-session.ts:117-136, packages/adapter-postgres/src/postgres-unit.ts:48-57, packages/adapter-postgres/src/run-postgres-session.ts:53-57, packages/adapter-postgres/src/run-postgres-session.ts:70-92, packages/adapter-postgres/src/run-postgres-session.ts:107-114, packages/adapter-postgres/src/run-postgres-session.ts:137-146, packages/adapter-postgres/src/postgres-adapter.ts:119-138 -->

## Settings and limits

- The retry count equals the pool's `max` connections; the pool size comes from the placement's `pool`.
- `accelerations.rowLocks`: setting, boolean, default `true`; `false` removes `rows.lock` from the unit.

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:93, packages/adapter-postgres/src/run-postgres-session.ts:131-136, packages/adapter-postgres/src/acceleration-options.ts:7, packages/adapter-postgres/src/mask-unit.ts:9-18 -->

## Where to go next

- [Map a driver error of a unit](map-a-driver-error-of-a-unit.md): a failed unit's error becomes a keelwerk error.
- [Send a wake-up after commit](send-a-wake-up-after-commit.md): a committed unit reports its scopes and queues.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
