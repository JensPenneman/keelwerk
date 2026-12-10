# Create a durable PGlite adapter

<!-- page: template=flow-page/1 head=a1eff492 -->

A test gets a PGlite data adapter whose database lives in a directory, so a second runtime or command finds what the first one wrote.

<!-- src: packages/testing/src/harness/durable-pglite-factory.ts:9-27 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls durablePgliteFactory create"])
  S1{"Is the strategy shared-tables?"}
  S2["Open PGlite in the data directory"]
  S3["Create the role kw_app on connect"]
  E1(["E1: core.unsupported 422"])
  E2(["E2: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result             | When                                           | The caller receives                                                                 | Proved by                                                      |
| --- | ------------------ | ---------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| E1  | `core.unsupported` | The placement strategy is not `shared-tables`. | 422: "PGlite hosts the shared-tables strategy, not" and the strategy.               | `packages/testing/src/harness/durable-pglite-factory.ts:28-32` |
| E2  | `ok`               | The strategy is `shared-tables`.               | A data adapter with the id `pglite` that answers the identity that `identity` maps. | `packages/testing/src/harness/durable-pglite-factory.ts:33-71` |

<!-- src: packages/testing/src/harness/durable-pglite-factory.ts:28-32, packages/testing/src/harness/durable-pglite-factory.ts:33-71 -->

## Steps

- **S1** Only the shared-tables strategy is hosted.
- **S2** `dataDirOf` names the directory for a placement; an answer of nothing keeps the database in memory. A directory copied back rewinds the database.
- **S3** `connect` creates the login role `kw_app` with no superuser, BYPASSRLS, database or role rights when it is missing. Command receipts are added to the schema. `identity` may map the system id and the timeline, as a point-in-time recovery does.

<!-- src: packages/testing/src/harness/durable-pglite-factory.ts:9-14, packages/testing/src/harness/durable-pglite-factory.ts:33-70, packages/testing/src/harness/identity-of.ts:1-5 -->

## Settings and limits

- `dataDirOf`: option, function from a placement to a directory, default none; where the database lives, in memory when it answers nothing.
- `identity`: option, function, default none; maps the identity the database reports to the one the adapter answers.

<!-- src: packages/testing/src/harness/durable-pglite-factory.ts:16-19, packages/testing/src/harness/durable-pglite-factory.ts:33 -->

## Where to go next

- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
