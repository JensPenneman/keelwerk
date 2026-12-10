# Open the project connection

<!-- page: template=flow-page/1 head=a1eff492 -->

A command run inside a project reaches the project's app: over the development socket, or through a runtime started in the same process.

<!-- src: packages/cli/src/connections/project-connection.ts:66-113 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Open a connection](open-a-connection.md).

## Diagram

```mermaid
flowchart TD
  START(["A command runs in a project"])
  S1{"The profile names a deployment file?"}
  S2{"The development socket answers?"}
  S3{"The deployment file loads?"}
  S4{"The deployment holds an app?"}
  S5["Start a serving runtime, no listener"]
  S6{"A backend must be looked up?"}
  S7{"The backend query answers ok?"}
  S8{"The backend has an app?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: ok"])
  E3(["E3: cli.deployment_not_loadable exit 10"])
  E4(["E4: usage error exit 2"])
  E5(["E5: passed through"])
  E6(["E6: usage error exit 2"])
  E7(["E7: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| E7
  S6 -->|"yes"| S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 -->|"no"| E6
  S8 -->|"yes"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E7 ok
  class E1,E3,E4,E6,E5 err
```

## Endings

| End | Result                        | When                                                                 | The caller receives                                                                            | Proved by                                                                                                                                                                                                                                  |
| --- | ----------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `usage error`                 | The profile holds no deployment file.                                | Exit 2 and "The project has no deployment file."                                               | `packages/cli/src/connections/project-connection.ts:79`                                                                                                                                                                                    |
| E2  | `ok`                          | The socket file exists and a request to it is answered.              | A socket link to the running development server.                                               | [connections.test.ts](../../test/connections.test.ts): "goes to .keelwerk/dev.sock while keelwerk dev runs"; [connections.test.ts](../../test/connections.test.ts): "a deployment file under .launchway has its project root one level up" |
| E3  | `cli.deployment_not_loadable` | The file cannot be imported, or its default export is no deployment. | Exit 10 and a message that names the file.                                                     | `packages/cli/src/db/load-definition.ts:21-35`, `packages/cli/src/exit-code-for.ts:19-20`                                                                                                                                                  |
| E4  | `usage error`                 | The deployment lists no app.                                         | Exit 2 and "The deployment serves no app."                                                     | `packages/cli/src/connections/project-connection.ts:92`                                                                                                                                                                                    |
| E5  | `passed through`              | The query for the backend is refused.                                | The error of the answer; the runtime is stopped first.                                         | `packages/cli/src/connections/project-connection.ts:54`                                                                                                                                                                                    |
| E6  | `usage error`                 | No backend has the given name or id.                                 | Exit 2 and "No backend is named" with the name; the runtime is stopped first.                  | [call-project.test.ts](../../test/call-project.test.ts): "in a project the CLI creates a backend and a tenant through the control path and lists them in the next process"                                                                 |
| E7  | `ok`                          | No lookup is needed, or the backend is found.                        | An in-process link to the app, as operator, and a close that stops the runtime within 1000 ms. | [project-connection.test.ts](../../test/project-connection.test.ts): "a command of the CLI in a project runs a serving process: it starts no worker and takes no job"                                                                      |

<!-- src: packages/cli/src/connections/project-connection.ts:74-113, packages/cli/src/db/load-definition.ts:18-38, packages/cli/src/exit-code-for.ts:3-26, packages/cli/test/connections.test.ts:9-37, packages/cli/test/project-connection.test.ts:43-70, packages/cli/test/call-project.test.ts:104, packages/cli/src/connections/project-connection.ts:81-88, packages/cli/src/connections/project-connection.ts:62, packages/cli/src/connections/project-connection.ts:102-108, packages/cli/src/connections/project-connection.ts:110 -->

## Steps

- **S1** The deployment file is the one that [Resolve the profile](resolve-the-profile.md) found.
- **S2** The socket is the path in `.keelwerk/dev-socket` of the project root, else `.keelwerk/dev.sock`. A stale file refuses the request and counts as no server. For `.launchway/deployment.ts` the project root is the parent of `.launchway`.
- **S5** The runtime has the role `serve` and no listener, so a command never takes jobs. A failure to start is not caught here.
- **S6** A lookup is needed when a backend is named and there are several apps or a tenant is given; with one app and no tenant the first app serves.
- **S7** The query is `core.backend.query`, filtered by id when the text starts with `bknd_`, else by name.
- **S8** The row's `app` field names the app; its `id` goes into the backend header.

<!-- src: packages/cli/src/connections/project-connection.ts:17-64, packages/cli/src/connections/project-connection.ts:74-113, packages/cli/src/context/project-root-of.ts:1-11 -->

## Settings and limits

- The runtime stops within 1000 ms when the connection closes or when opening fails.

<!-- src: packages/cli/src/connections/project-connection.ts:107-110 -->

## Where to go next

- [Open a connection](open-a-connection.md): the other kinds of connection.
- [Run the project in development](run-the-project-in-development.md): starts the development socket.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
