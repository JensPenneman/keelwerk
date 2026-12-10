# Check the health of the adapter

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller asks whether the adapter can reach its database; the answer says yes, or says no with the reason, and never throws.

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:180-189 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Connect the adapter](connect-the-adapter.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller asks for the health"])
  S1{"Adapter is connected?"}
  S2["Run select 1 on the pool"]
  S3{"Query succeeds?"}
  E1(["E1: ok 200"])
  E2(["E2: ok 200"])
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
  class E1,E2,E3 ok
```

## Endings

| End | Result | When                                                     | The caller receives                                               | Proved by                                                                                                      |
| --- | ------ | -------------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | The adapter has not connected, or it is closed.          | No HTTP answer; `{ ok: false, detail: "not connected" }`.         | [errors.postgres.test.ts](../../test/errors.postgres.test.ts): "a closed adapter is unavailable and unhealthy" |
| E2  | `ok`   | The query fails, such as when the server is unreachable. | No HTTP answer; `{ ok: false, detail }` with the error's message. | `packages/adapter-postgres/src/create-postgres-instance.ts:185-187`                                            |
| E3  | `ok`   | The query succeeds.                                      | No HTTP answer; `{ ok: true }`.                                   | [units.postgres.test.ts](../../test/units.postgres.test.ts): "health is ok while connected"                    |

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:181-188, packages/adapter-postgres/test/errors.postgres.test.ts:159, packages/adapter-postgres/test/units.postgres.test.ts:57 -->

## Steps

- **S1** The adapter reads its own state and opens no connection for it.
- **S2** The query `select 1` runs on a connection of the pool. It waits for a free one like any other query and fails when none opens within `connectionTimeoutMs`.
- **S3** Any error is turned into the answer; the call itself resolves.

<!-- src: packages/adapter-postgres/src/create-postgres-instance.ts:181-182, packages/adapter-postgres/src/create-postgres-instance.ts:184, packages/adapter-postgres/src/connections/create-postgres-pool.ts:31, packages/adapter-postgres/src/create-postgres-instance.ts:185-188 -->

## Settings and limits

- `connectionTimeoutMs`: setting, integer `1` or more, default `10000`; how long the pool waits for a connection.

<!-- src: packages/adapter-postgres/src/postgres-options-schema.ts:31, packages/adapter-postgres/src/connections/create-postgres-pool.ts:31 -->

## Where to go next

- [Connect the adapter](connect-the-adapter.md): the pool the query runs on.
- [Close the adapter](close-the-adapter.md): after a close the answer is "not connected".
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
