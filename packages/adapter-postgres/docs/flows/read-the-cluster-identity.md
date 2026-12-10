# Read the cluster identity

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller reads the identity of the database cluster, its system identifier and its timeline, so a restore or a promotion can be told from an ordinary restart.

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:196, packages/adapter-postgres/src/postgres-identity.ts:13-27 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Connect the adapter](connect-the-adapter.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller reads the cluster identity"])
  S1{"Adapter is connected?"}
  S2["Query the system identifier and the timeline"]
  S3{"Query returns a row?"}
  E1(["E1: core.unavailable 503"])
  E2(["E2: passed through"])
  E3(["E3: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1 err
  class E2 neutral
```

## Endings

| End | Result             | When                                                                        | The caller receives                                                                                       | Proved by                                                                                                           |
| --- | ------------------ | --------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable` | The adapter has not connected, or it is closed.                             | A rejection: "the postgres adapter is not connected".                                                     | [units.postgres.test.ts](../../test/units.postgres.test.ts): "identity of an adapter that is not connected rejects" |
| E2  | `passed through`   | The query fails, such as when the connection is lost, or it returns no row. | A rejection: the driver's error unchanged, or a plain Error "the cluster identity query returned no row". | `packages/adapter-postgres/src/postgres-identity.ts:16-25`                                                          |
| E3  | `ok`               | The query returns its row.                                                  | No HTTP answer; `{ systemId, timeline }`, both as decimal text.                                           | [units.postgres.test.ts](../../test/units.postgres.test.ts): "identity names the cluster and its timeline"          |

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:79-82, packages/adapter-postgres/src/create-postgres-instance.ts:196, packages/adapter-postgres/test/units.postgres.test.ts:96, packages/adapter-postgres/src/postgres-identity.ts:16-26, packages/adapter-postgres/test/units.postgres.test.ts:61 -->

## Steps

- **S1** The adapter reads its own state and opens no connection for it.
- **S2** The system identifier changes when the cluster is restored from a backup. The timeline is the one the next WAL record is written on, so a promotion or a point-in-time recovery changes it at once, before the next checkpoint. A server in recovery answers the timeline of its checkpoint.
- **S3** The query runs on a connection of the pool. The result is read as one row of two texts.

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:79-82, packages/adapter-postgres/src/postgres-identity.ts:3-12, packages/adapter-postgres/src/postgres-identity.ts:16-26 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/adapter-postgres/src/postgres-identity.ts:13-27 -->

## Where to go next

- [Connect the adapter](connect-the-adapter.md): the pool the query runs on.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
