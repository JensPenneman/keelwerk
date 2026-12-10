# Connect the adapter

<!-- page: template=flow-page/1 head=a1eff492 -->

A deployment connects the adapter: it checks the placement, opens a pool and hands the first connection to the server and role checks.

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:110-151, packages/adapter-postgres/src/postgres-adapter.ts:111 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Create the adapter](create-the-adapter.md).

## Diagram

```mermaid
flowchart TD
  START(["A deployment connects the adapter"])
  S1{"Already connected?"}
  S2{"Strategy is shared-tables?"}
  S3{"Placement has a url?"}
  S4{"Placement options valid?"}
  S5["Create the pool"]
  S6[["Check the server and the role"]]
  E1(["E1: ok 200"])
  E2(["E2: core.unsupported 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.validation 422"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> S6
  S6 --> E5
  click S6 href "check-the-server-and-the-role.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2,E3,E4 err
  class E5 neutral
  class S6 link
```

Links in the diagram: [Check the server and the role](check-the-server-and-the-role.md).

## Endings

| End | Result             | When                                               | The caller receives                                                                           | Proved by                                                                                                               |
| --- | ------------------ | -------------------------------------------------- | --------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`               | The adapter is connected already.                  | No HTTP answer; the capabilities at once, with no second pool.                                | none                                                                                                                    |
| E2  | `core.unsupported` | The placement strategy is not `shared-tables`.     | A thrown error: "the postgres adapter runs the shared-tables placement only, not <strategy>". | [units.postgres.test.ts](../../test/units.postgres.test.ts): "a placement strategy other than shared-tables is refused" |
| E3  | `core.validation`  | The placement `url` is missing or empty.           | A thrown error: "the placement <id> needs a url".                                             | [units.postgres.test.ts](../../test/units.postgres.test.ts): "a placement without a url is refused"                     |
| E4  | `core.validation`  | An option is unknown or is not a positive integer. | A thrown error: "the placement <id> has invalid postgres options".                            | none                                                                                                                    |
| E5  | `continues`        | The checks pass and the pool exists.               | The first connection goes to the next page; the answer comes from there.                      | none                                                                                                                    |

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:111-133, packages/adapter-postgres/test/units.postgres.test.ts:87, packages/adapter-postgres/test/units.postgres.test.ts:101 -->

## Steps

- **S1** A second `connect` returns the capabilities without opening anything. The capabilities the adapter reports are masked by the accelerations that are switched off.
- **S2** Only `shared-tables` runs.
- **S3** The `url` is the application role's connection url.
- **S4** The options are validated; defaults apply when none are given, and an unknown key is refused.
- **S5** The pool tags its sessions with `applicationName`, uses the placement's pool size and idle timeout when given, and ends a transaction left idle after `idleInTransactionTimeoutMs`.
- **S6** The server and the role are checked on the first connection; see [Check the server and the role](check-the-server-and-the-role.md).

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:111-133, packages/adapter-postgres/src/postgres-options-schema.ts:25-52, packages/adapter-postgres/src/connections/create-postgres-pool.ts:24-34, packages/adapter-postgres/src/postgres-adapter.ts:111 -->

## Settings and limits

- `idleInTransactionTimeoutMs`: setting, integer `1` or more, default `30000`; the server ends a transaction idle longer than this.
- `connectionTimeoutMs`: setting, integer `1` or more, default `10000`; how long the pool waits for a new connection.

<!-- src: packages/adapter-postgres/src/postgres-options-schema.ts:31, packages/adapter-postgres/src/postgres-placement-options.ts:3-6, packages/adapter-postgres/src/connections/create-postgres-pool.ts:30-31 -->

## Where to go next

- [Check the server and the role](check-the-server-and-the-role.md): the first connection is checked.
- [Check the health of the adapter](check-the-health-of-the-adapter.md): a caller asks whether the database answers.
- [Read the cluster identity](read-the-cluster-identity.md): a caller reads the cluster identity.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
