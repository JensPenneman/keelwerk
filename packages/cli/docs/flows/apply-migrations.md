# Apply migrations

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer applies the pending migration files; with --contract the contract steps run too, once no live process runs an older build.

<!-- src: packages/cli/src/commands/db/apply.ts:1-76, packages/cli/src/db/apply-deployment.ts:1-84 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Open the deployment](open-the-deployment.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs db apply"])
  S1[["Open the deployment"]]
  S2["Provision each placement and app"]
  S3{"Live processes readable?"}
  S4{"Migrations apply?"}
  S5{"Any file applied or deferred?"}
  E1(["E1: cli.live_processes_unread exit 10"])
  E2(["E2: passed through"])
  E3(["E3: ok exit 0"])
  E4(["E4: ok exit 0"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| E4
  click S1 href "open-the-deployment.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3,E4 ok
  class E1,E2 err
  class S1 link
```

Links in the diagram: [Open the deployment](open-the-deployment.md).

## Endings

| End | Result                      | When                                                                                | The caller receives                                                                             | Proved by                                                                                                                                                                                                                                                                                                              |
| --- | --------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `cli.live_processes_unread` | With `--contract`, the live processes could not be read.                            | Exit 10 (unavailable); the message names the placement, app and the contract step left pending. | [db-apply.test.ts](../../test/db-apply.test.ts): "--contract is refused, the contract step stays pending, when the recorded id or the live processes cannot be read"                                                                                                                                                   |
| E2  | `passed through`            | A migration fails; the code is the error's own, or `cli.migration_failed` (exit 1). | The exit code of the error kind; the message starts with <placement>/<app>.                     | none                                                                                                                                                                                                                                                                                                                   |
| E3  | `ok`                        | Nothing was applied and nothing was deferred.                                       | Exit 0 and the line "nothing to apply".                                                         | [db-apply.test.ts](../../test/db-apply.test.ts): "db status lists pending files, db apply applies expand files and defers contract files until --contract"                                                                                                                                                             |
| E4  | `ok`                        | At least one file was applied or deferred.                                          | Exit 0; lines "<placement>/<app>: applied <file>" or "deferred <file>", and warning notes.      | [db-apply.test.ts](../../test/db-apply.test.ts): "db status lists pending files, db apply applies expand files and defers contract files until --contract"; [db-apply.test.ts](../../test/db-apply.test.ts): "--contract waits for no live process on another build, and the build id equals the one connect computes" |

<!-- src: packages/cli/src/commands/db/apply.ts:1-76, packages/cli/src/db/apply-deployment.ts:1-84, packages/cli/src/db/live-build-ids.ts:1-32, packages/cli/test/db-apply.test.ts:1-248 -->

## Steps

- **S1** The deployment file is found and its control store and placements are opened; the alias `migrate` runs the same command.
- **S2** Each placement and app gets its schema provisioned; placements with the memory dialect are skipped.
- **S3** Only with `--contract`: the live processes (not stopped, heartbeat within 30 seconds) must run this build. If they cannot be read, contract steps stay pending.
- **S4** A CliFailure is handed on as it is; a keelwerk error becomes a local failure with its kind and code; any other error is `cli.migration_failed`.
- **S5** Expand files apply; contract files are deferred (a line says to run `db apply --contract`) unless `--contract` is given.

<!-- src: packages/cli/src/commands/db/apply.ts:1-76, packages/cli/src/db/apply-deployment.ts:1-84, packages/cli/src/db/live-build-ids.ts:1-32, packages/cli/src/db/build-id-of.ts:1-26 -->

## Settings and limits

- `--contract`: flag, default off; contract steps run only when every live process runs this build.
- A live process is a row of `core.process` that is not stopped and whose heartbeat is at most 30 seconds old.

<!-- src: packages/cli/src/commands/db/apply.ts:1-76, packages/cli/src/db/apply-deployment.ts:1-84, packages/cli/src/db/live-build-ids.ts:1-32, packages/cli/src/db/build-id-of.ts:1-26 -->

## Where to go next

- [Open the deployment](open-the-deployment.md): every deployment command starts here.
- [Show migration status](show-migration-status.md): what is applied and pending.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
