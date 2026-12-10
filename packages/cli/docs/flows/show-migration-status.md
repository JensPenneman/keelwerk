# Show migration status

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer lists, per placement and app, the migration files the history holds and the files that are still pending.

<!-- src: packages/cli/src/commands/db/status.ts:1-46, packages/cli/src/db/status-of-deployment.ts:1-40 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Open the deployment](open-the-deployment.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs db status"])
  S1[["Open the deployment"]]
  S2["Compare history with files"]
  S3{"Any placement holds a schema?"}
  E1(["E1: ok exit 0"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| E2
  click S1 href "open-the-deployment.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
  class S1 link
```

Links in the diagram: [Open the deployment](open-the-deployment.md).

## Endings

| End | Result | When                                         | The caller receives                                                            | Proved by                                                                                                                                                  |
| --- | ------ | -------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | No placement holds a schema.                 | Exit 0 and the line "no placement holds a schema".                             | none                                                                                                                                                       |
| E2  | `ok`   | At least one placement and app has a status. | Exit 0; per placement and app the lines "applied <file>" and "pending <file>". | [db-apply.test.ts](../../test/db-apply.test.ts): "db status lists pending files, db apply applies expand files and defers contract files until --contract" |

<!-- src: packages/cli/src/commands/db/status.ts:1-46, packages/cli/src/db/status-of-deployment.ts:1-40, packages/cli/test/db-apply.test.ts:1-248 -->

## Steps

- **S1** The deployment file is found and opened as for every deployment command.
- **S2** The history of each placement and app is read; a failing read counts as empty. A file not in the history is pending.
- **S3** Placements with the memory dialect are left out.

<!-- src: packages/cli/src/commands/db/status.ts:1-46, packages/cli/src/db/status-of-deployment.ts:1-40 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/db/status.ts:1-46, packages/cli/src/db/status-of-deployment.ts:1-40 -->

## Where to go next

- [Apply migrations](apply-migrations.md): applies the pending files.
- [Open the deployment](open-the-deployment.md): every deployment command starts here.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
