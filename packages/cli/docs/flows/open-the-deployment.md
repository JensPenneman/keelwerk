# Open the deployment

<!-- page: template=flow-page/1 head=a1eff492 -->

The commands db apply, db status and db verify find the deployment file and open its control store and placements before they run.

<!-- src: packages/cli/src/commands/db/deployment-path-of.ts:1-20, packages/cli/src/db/open-deployment.ts:1-127 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A deployment command starts"])
  S1{"Deployment file found?"}
  S2{"Connection is the project?"}
  S3{"File loads as a deployment?"}
  S4{"Infrastructure provides the adapter?"}
  S5{"URL variable is set?"}
  S6{"Placements reachable?"}
  S7{"Recorded id readable?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: cli.deployment_not_loadable exit 10"])
  E4(["E4: cli.adapter_missing exit 10"])
  E5(["E5: cli.placement_url_unset exit 10"])
  E6(["E6: cli.placement_unreachable exit 10"])
  E7(["E7: cli.deployment_id_unread exit 10"])
  E8(["E8: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"no"| E6
  S6 -->|"yes"| S7
  S7 -->|"no"| E7
  S7 -->|"yes"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4,E5,E6,E7 err
  class E8 neutral
```

## Endings

| End | Result                        | When                                                      | The caller receives                                                      | Proved by                                                                                                                                                            |
| --- | ----------------------------- | --------------------------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`                 | No deployment file is found.                              | Exit 2; the message names `--config`, `KEELWERK_CONFIG` and the project. | [db-verify.test.ts](../../test/db-verify.test.ts): "db verify, apply and status refuse a missing deployment file and a profile connection"                           |
| E2  | `usage error`                 | The connection is a profile or the operator socket.       | Exit 2; the message says to run in the project or pass `--config`.       | [db-verify.test.ts](../../test/db-verify.test.ts): "db verify, apply and status refuse a missing deployment file and a profile connection"                           |
| E3  | `cli.deployment_not_loadable` | The import throws or the default export is no deployment. | Exit 10 (unavailable) and the reason.                                    | [db-verify.test.ts](../../test/db-verify.test.ts): "db verify, apply and status refuse a missing deployment file and a profile connection"                           |
| E4  | `cli.adapter_missing`         | No infrastructure entry provides the adapter.             | Exit 10 (unavailable) and the name of the store or placement.            | none                                                                                                                                                                 |
| E5  | `cli.placement_url_unset`     | The URL reads an environment variable that is not set.    | Exit 10 (unavailable) and the name of the store or placement.            | none                                                                                                                                                                 |
| E6  | `cli.placement_unreachable`   | The connect to the control store or a placement fails.    | Exit 10 (unavailable) and the reason.                                    | none                                                                                                                                                                 |
| E7  | `cli.deployment_id_unread`    | Reading the recorded deployment id throws.                | Exit 10 (unavailable) and the reason.                                    | [db-apply.test.ts](../../test/db-apply.test.ts): "--contract is refused, the contract step stays pending, when the recorded id or the live processes cannot be read" |
| E8  | `continues`                   | The control store and every placement are open.           | The calling command goes on with the opened deployment.                  | [db-apply.test.ts](../../test/db-apply.test.ts): "db status lists pending files, db apply applies expand files and defers contract files until --contract"           |

<!-- src: packages/cli/src/commands/db/deployment-path-of.ts:1-20, packages/cli/src/db/open-deployment.ts:1-127, packages/cli/src/db/load-definition.ts:1-38, packages/cli/src/db/connect-adapter.ts:1-41, packages/cli/test/db-verify.test.ts:1-135, packages/cli/test/db-apply.test.ts:1-248 -->

## Steps

- **S1** Project mode supplies the file from `--config`, `KEELWERK_CONFIG` or the nearest `keelwerk.config.ts` or `.launchway/deployment.ts`.
- **S2** A profile or the operator socket has no action that applies migrations or reads chains, so these commands refuse them.
- **S3** The file is imported and its default export must be a deployment definition.
- **S4** The control store and every placement need an infrastructure entry that provides their adapter.
- **S5** A URL that reads an environment variable needs that variable set.
- **S6** The control store is opened first with a probe id, then each placement; a failed connect closes the adapter first.
- **S7** The deployment id recorded in the control store is read; a control store without tables has none and the probe id is used.

<!-- src: packages/cli/src/commands/db/deployment-path-of.ts:1-20, packages/cli/src/db/open-deployment.ts:1-127, packages/cli/src/db/load-definition.ts:1-38, packages/cli/src/db/connect-adapter.ts:1-41, packages/cli/src/db/recorded-id-of.ts:1-14 -->

## Settings and limits

- `KEELWERK_CONFIG`: environment value, a deployment file path; `--config` wins over it.

<!-- src: packages/cli/src/commands/db/deployment-path-of.ts:1-20, packages/cli/src/db/open-deployment.ts:1-127, packages/cli/src/db/load-definition.ts:1-38, packages/cli/src/db/connect-adapter.ts:1-41, packages/cli/src/db/recorded-id-of.ts:1-14 -->

## Where to go next

- [Apply migrations](apply-migrations.md): writes the pending files.
- [Show migration status](show-migration-status.md): lists applied and pending files.
- [Verify ledger anchors](verify-ledger-anchors.md): compares chains with anchors.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
