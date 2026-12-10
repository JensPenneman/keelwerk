# Run the command line

<!-- page: template=flow-page/1 head=a1eff492 -->

The binary reads its arguments, resolves the connection and the surface, runs one command and ends the process with the exit code.

<!-- src: packages/cli/src/bin/keelwerk.ts:1-36, packages/cli/src/bin/end-process.ts:1-30, packages/cli/src/run-cli.ts:1-134, packages/cli/src/build-cli-app.ts:1-73, packages/cli/src/determine-exit-code.ts:1-13 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A person runs the keelwerk binary"])
  S1["Scan the global options"]
  S2["Resolve the connection"]
  S3{"Connection and surface load?"}
  S4["Build the application"]
  S5{"Completions asked?"}
  S6["Run the command"]
  S7{"Interrupted by SIGINT?"}
  E1(["E1: passed through"])
  E2(["E2: ok exit 0"])
  E3(["E3: ok"])
  E4(["E4: interrupted exit 130"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"no"| S6
  S5 -->|"yes"| E2
  S6 --> S7
  S7 -->|"no"| E3
  S7 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1,E4 err
```

## Endings

| End | Result           | When                                                                  | The caller receives                                                                                   | Proved by                                                                                                                                                                                                                                   |
| --- | ---------------- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through` | Resolving the connection or loading the surface throws a CLI failure. | A message on standard error; exit 2 for usage, 130 for an interrupt, else the code of the error kind. | [exit-codes.test.ts](../../test/exit-codes.test.ts): "a %s answer ends the command with exit code %i"; [exit-codes.test.ts](../../test/exit-codes.test.ts): "with --output json standard error receives the wire error"                     |
| E2  | `ok`             | The first word is `__complete`.                                       | Exit 0 and the proposals, from the cached surface and without a network call.                         | [completion.test.ts](../../test/completion.test.ts): "__complete answers from the cached surface without a network call"                                                                                                                    |
| E3  | `ok`             | The command returns.                                                  | The exit code the command left, 0 unless it set one; 2 for a parser usage error.                      | [bin/end-process.test.ts](../../test/bin/end-process.test.ts): "the code is the command’s, whatever it is"; [exit-codes.test.ts](../../test/exit-codes.test.ts): "an unknown command, an unknown flag and a bad value are usage errors (2)" |
| E4  | `interrupted`    | The first signal was SIGINT.                                          | Exit 130.                                                                                             | [exit-codes.test.ts](../../test/exit-codes.test.ts): "an interrupt while a request is in flight ends with 130"                                                                                                                              |

<!-- src: packages/cli/src/bin/keelwerk.ts:1-36, packages/cli/src/bin/end-process.ts:1-30, packages/cli/src/run-cli.ts:1-134, packages/cli/src/build-cli-app.ts:1-73, packages/cli/src/determine-exit-code.ts:1-13, packages/cli/src/exit-code-for.ts:1-37, packages/cli/test/exit-codes.test.ts:1-95, packages/cli/test/completion.test.ts:1-41, packages/cli/test/bin/end-process.test.ts:1-58, packages/cli/src/run-cli.ts:93-98, packages/cli/src/exit-code-for.ts:28-37, packages/cli/src/run-cli.ts:48, packages/cli/src/run-cli.ts:133, packages/cli/src/bin/keelwerk.ts:17-18, packages/cli/src/run-cli.ts:82-85, packages/cli/src/bin/keelwerk.ts:27 -->

## Steps

- **S1** The options `--profile`, `--backend`, `--tenant`, `--socket` and `--config` are read before the command runs; the hidden word `__complete` asks for completions and is no command.
- **S2** A deployment-level command such as `backend`, `tenant` or `operator` drops the tenant of the profile. The connection is a profile, a socket, the project, or none.
- **S3** Only `call`, `introspect` and `login` without `--token` load the surface, from the cache when it is current. A failure is printed and its code returned; help and completions ignore it.
- **S4** The tree holds the framework commands and, under `call`, one route per action. Without a surface, `call` answers with a usage error.
- **S5** The completions are written one per line.
- **S6** The connection is closed afterwards. The first interrupt or termination signal aborts the run; a second signal ends the process with 130 at once.
- **S7** The process ends only after standard output and standard error are written out, so a connection that still waits cannot keep it alive.

<!-- src: packages/cli/src/run-cli.ts:1-134, packages/cli/src/build-cli-app.ts:1-73, packages/cli/src/context/deployment-level-profile.ts:1-38, packages/cli/src/context/scan-global-options.ts:1-26 -->

## Settings and limits

- A second termination signal ends the process with exit code 130 at once.

<!-- src: packages/cli/src/run-cli.ts:1-134, packages/cli/src/build-cli-app.ts:1-73, packages/cli/src/context/deployment-level-profile.ts:1-38, packages/cli/src/context/scan-global-options.ts:1-26 -->

## Where to go next

- [Call an action](call-an-action.md): the command `call`.
- [Print a completion script](print-a-completion-script.md): the shell side of completions.
- [Resolve the profile](resolve-the-profile.md): how the connection is chosen.
- [Open a connection](open-a-connection.md): how the link is opened.
- [Load the surface](load-the-surface.md): how the surface is cached and refreshed.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
