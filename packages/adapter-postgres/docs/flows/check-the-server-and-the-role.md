# Check the server and the role

<!-- page: template=flow-page/1 head=a1eff492 -->

The adapter opens its first connection and refuses a server older than the supported PostgreSQL major and a role that could switch row-level security off.

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:134-150, packages/adapter-postgres/src/check-server-version.ts:8-19, packages/adapter-postgres/src/check-role.ts:8-25 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Connect the adapter](connect-the-adapter.md).

## Diagram

```mermaid
flowchart TD
  START(["The adapter opens its first connection"])
  S1{"Connection opens?"}
  S2{"Failure is a lost connection?"}
  S3{"Server is a supported PostgreSQL major or newer?"}
  S4{"Role is no superuser, no BYPASSRLS?"}
  S5["Keep the pool"]
  E1(["E1: passed through"])
  E2(["E2: core.unavailable"])
  E3(["E3: core.unsupported"])
  E4(["E4: core.internal"])
  E5(["E5: ok"])
  START --> S1
  S1 -->|"no"| S2
  S1 -->|"yes"| S3
  S2 -->|"no"| E1
  S2 -->|"yes"| E2
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E2,E3,E4 err
  class E1 neutral
```

## Endings

| End | Result             | When                                                                                         | The caller receives                                                                                                     | Proved by                                                                                                                                                                        |
| --- | ------------------ | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through`   | A driver error that is no lost connection, such as a refused password or a missing database. | The driver's error unchanged; the pool is ended.                                                                        | none                                                                                                                                                                             |
| E2  | `core.unavailable` | The server cannot be reached or ends the connection.                                         | A thrown error: "The database is unreachable: the connection was lost or could not be opened."; the pool is ended.      | none                                                                                                                                                                             |
| E3  | `core.unsupported` | The server's major version is below 18.                                                      | A thrown error: "PostgreSQL 18 or newer is required, found major <n>"; the pool is ended.                               | none                                                                                                                                                                             |
| E4  | `core.internal`    | The role is a superuser, has `BYPASSRLS`, or is missing from `pg_roles`.                     | A thrown error naming the role: "the adapter needs a role with NOSUPERUSER and NOBYPASSRLS".                            | [units.postgres.test.ts](../../test/units.postgres.test.ts): "refuses a superuser"; [units.postgres.test.ts](../../test/units.postgres.test.ts): "refuses a role with BYPASSRLS" |
| E5  | `ok`               | Both checks pass.                                                                            | No HTTP answer; the adapter keeps its pool and reports its capabilities, such as `rowLocks` and the notify change feed. | [units.postgres.test.ts](../../test/units.postgres.test.ts): "declares the PostgreSQL capabilities on PostgreSQL 18"                                                             |

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:134-150, packages/adapter-postgres/src/map-postgres-error.ts:43-53, packages/adapter-postgres/src/check-server-version.ts:12-17, packages/adapter-postgres/src/check-role.ts:17-24, packages/adapter-postgres/test/units.postgres.test.ts:46, packages/adapter-postgres/test/units.postgres.test.ts:68, packages/adapter-postgres/test/units.postgres.test.ts:75 -->

## Steps

- **S1** The pool hands out one connection; the version and role queries run on it, and it is released after the checks.
- **S2** Lost-connection errors are the SQLSTATE class `08`, the codes `57P01` to `57P05`, `25P03`, `25P04` and `53300`, and socket errors such as `ECONNREFUSED` and `ETIMEDOUT`.
- **S3** The server version is read from `server_version_num`.
- **S4** The role is `current_user` in `pg_roles`; forced row-level security is the tenant backstop, and either attribute would switch it off.
- **S5** The pool and a query builder over it become the adapter's connection.

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:134-149, packages/adapter-postgres/src/is-connection-failure.ts:3-52, packages/adapter-postgres/src/check-server-version.ts:8-12, packages/adapter-postgres/src/check-role.ts:4-16 -->

## Settings and limits

- At least PostgreSQL `18`; older servers are refused.

<!-- src: packages/adapter-postgres/src/check-server-version.ts:4-5 -->

## Where to go next

- [Run a unit of work](run-a-unit-of-work.md): the connected adapter runs transactions.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
