# Start a PostgreSQL container

<!-- page: template=flow-page/1 head=a1eff492 -->

A test starts one throwaway PostgreSQL container on a free host port, with an application role, and gets its URLs and a stop function.

<!-- src: packages/testing/src/postgres/start-postgres.ts:15-35, packages/testing/src/postgres/start-postgres.ts:44-125 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls startPostgres"])
  S1{"Is a host port free?"}
  S2{"Does the container start?"}
  S3{"Do role, version and counter steps pass?"}
  S4["Build the result"]
  E1(["E1: passed through"])
  E2(["E2: refused at set-up"])
  E3(["E3: passed through"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result              | When                                                                                                                             | The caller receives                                                                                                                 | Proved by                                                                                                          |
| --- | ------------------- | -------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| E1  | `passed through`    | No port from 20000 to 29999 can be listened on at the four addresses.                                                            | The `Error` of the port search, unchanged: "No host port from 20000 to 29999 can be listened on at 0.0.0.0, ::, 127.0.0.1 and ::1." | `packages/testing/src/postgres/free-host-port.ts:66-68`                                                            |
| E2  | `refused at set-up` | The container does not start.                                                                                                    | An `Error`: "Starting the PostgreSQL container with host port" and the port, "failed:" and the cause, which is kept as `cause`.     | `packages/testing/src/postgres/start-postgres.ts:58-63`                                                            |
| E3  | `passed through`    | Creating the application role, reading the server version or reading the deadlock counter fails; the container is stopped first. | The `Error` of the failed step, unchanged.                                                                                          | `packages/testing/src/postgres/start-postgres.ts:64-88`; `packages/testing/src/postgres/start-postgres.ts:121-124` |
| E4  | `ok`                | The container runs and every step passes.                                                                                        | `adminUrl`, `appUrl`, `version`, `containerId` and `stop`; with `restartable` also `stopServer` and `startServer`.                  | `packages/testing/src/postgres/start-postgres.ts:120`                                                              |

<!-- src: packages/testing/src/postgres/start-postgres.ts:47, packages/testing/src/postgres/start-postgres.ts:58-63, packages/testing/src/postgres/start-postgres.ts:64-88, packages/testing/src/postgres/start-postgres.ts:89-124, packages/testing/src/postgres/free-host-port.ts:66-68, packages/testing/test/start-postgres.postgres.test.ts:34, packages/testing/test/start-postgres-restart.postgres.test.ts:27 -->

## Steps

- **S1** The port comes from 20000 to 29999 and is one that this process can listen on at `0.0.0.0`, `::`, `127.0.0.1` and `::1`, so that the container runtime never picks one.
- **S2** The image is `postgres:18.7-alpine`, labelled `keelwerk-test`, with the data directory on tmpfs, container port 5432 published on the host port and the server option `max_connections` 200. With `restartable` a supervising shell runs the server.
- **S3** The role `kw_app` has no superuser right and no BYPASSRLS, so forced row-level security applies. The deadlock counter is read unless `checkDeadlocks` is `false`.
- **S4** `appUrl` is `adminUrl` with the role `kw_app`. The result stops through the page that follows.

<!-- src: packages/testing/src/postgres/start-postgres.ts:47-52, packages/testing/src/postgres/start-postgres.ts:64-84, packages/testing/src/postgres/start-postgres.ts:89-120, packages/testing/src/postgres/postgres-image.ts:2, packages/testing/src/postgres/server-options.ts:5, packages/testing/src/postgres/create-application-role.ts:14-22 -->

## Settings and limits

- `checkDeadlocks`: option, true or false, default `true`; whether `stop` checks the deadlock counter.
- `restartable`: option, true or false, default `false`; whether the server runs under a shell so that it can stop and start again.
- Host port from `20000` to `29999`, at the container port `5432`; the image `postgres:18.7-alpine`; `max_connections` `200`.

<!-- src: packages/testing/src/postgres/start-postgres.ts:36-46, packages/testing/src/postgres/start-postgres.ts:85, packages/testing/src/postgres/free-host-port.ts:9, packages/testing/src/postgres/postgres-image.ts:2, packages/testing/src/postgres/server-options.ts:5 -->

## Where to go next

- [Stop a PostgreSQL container](stop-a-postgresql-container.md): the checks when the container ends.
- [Restart a PostgreSQL server](restart-a-postgresql-server.md): the server of a restartable container.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
