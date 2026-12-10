# Open a connection

<!-- page: template=flow-page/1 head=a1eff492 -->

A command that talks to a deployment turns its resolved profile into a link: the project, an operator socket or a remote URL.

<!-- src: packages/cli/src/context/resolve-connection.ts:15-40, packages/cli/src/connections/socket-connection.ts:14-25, packages/cli/src/connections/remote-connection.ts:13-18 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Resolve the profile](resolve-the-profile.md), [Run the command line](run-the-command-line.md).

## Diagram

```mermaid
flowchart TD
  START(["A command needs a link"])
  S1{"The profile kind is none?"}
  S2{"The profile kind is project?"}
  S3[["Open the project connection"]]
  S4{"The profile kind is socket?"}
  S5{"A named profile has a good URL?"}
  S6{"A tenant and a backend name are given?"}
  S7[["Look up a backend id"]]
  S8{"The remote URL passes the scheme rule?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: ok"])
  E3(["E3: usage error exit 2"])
  E4(["E4: ok"])
  E5(["E5: ok"])
  E6(["E6: usage error exit 2"])
  E7(["E7: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S4
  S3 --> E2
  S4 -->|"yes"| S5
  S4 -->|"no"| S8
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 --> E5
  S8 -->|"no"| E6
  S8 -->|"yes"| E7
  click S3 href "open-the-project-connection.md"
  click S7 href "look-up-a-backend-id.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E4,E5,E7 ok
  class E1,E3,E6 err
  class S3,S7 link
```

Links in the diagram: [Open the project connection](open-the-project-connection.md), [Look up a backend id](look-up-a-backend-id.md).

## Endings

| End | Result        | When                                                                          | The caller receives                                                                                   | Proved by                                                                                                                                                                               |
| --- | ------------- | ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | The profile has the kind `none`.                                              | Exit 2 and "No connection. Use --profile <name>, --socket <path>, or run inside a project."           | `packages/cli/src/context/resolve-connection.ts:20-23`                                                                                                                                  |
| E2  | `ok`          | The project connection opens; its own endings are on its page.                | A link and a way to close it.                                                                         | [connections.test.ts](../../test/connections.test.ts): "goes to .keelwerk/dev.sock while keelwerk dev runs"                                                                             |
| E3  | `usage error` | A named socket profile has no URL, or a URL that breaks the scheme rule.      | Exit 2 and the reason.                                                                                | `packages/cli/src/context/resolve-connection.ts:28-34`                                                                                                                                  |
| E4  | `ok`          | The profile has no tenant, or no backend, or a backend that is already an id. | A link over the socket; the backend is sent as given.                                                 | [surface-cache.test.ts](../../test/surface-cache.test.ts): "--socket goes over the operator socket"                                                                                     |
| E5  | `ok`          | A tenant and a backend name are given; the name is looked up first.           | A link over the socket that sends the backend id; a failed look-up ends with the endings of its page. | [operator-socket.test.ts](../../test/operator-socket.test.ts): "call --tenant <id> --backend <name> sends the backend id: the right name is served, a wrong or unknown name is refused" |
| E6  | `usage error` | The remote profile has no URL or a URL that breaks the scheme rule.           | Exit 2 and the reason.                                                                                | [connections.test.ts](../../test/connections.test.ts): "refuses http:// to a host that is no loopback address before anything is sent"                                                  |
| E7  | `ok`          | The remote URL is `https://`, or `http://` to a loopback host.                | A link over HTTP with the token as bearer credential; no request is sent at this point.               | [connections.test.ts](../../test/connections.test.ts): "accepts http:// to a loopback host"                                                                                             |

<!-- src: packages/cli/src/context/resolve-connection.ts:19-39, packages/cli/src/connections/socket-connection.ts:18-25, packages/cli/src/connections/remote-connection.ts:13-18, packages/cli/src/context/profile-url-problem.ts:11-28, packages/cli/test/connections.test.ts:9-67, packages/cli/test/surface-cache.test.ts:44-49, packages/cli/test/operator-socket.test.ts:242, packages/cli/src/context/resolve-connection.ts:25, packages/cli/src/connections/socket-connection.ts:19-21, packages/cli/src/connections/socket-connection.ts:22-24, packages/cli/src/connections/remote-connection.ts:14-16, packages/cli/src/connections/remote-connection.ts:17 -->

## Steps

- **S1** A profile of kind `none` is the only one with no way to connect.
- **S2** A project profile has the path of the deployment file.
- **S4** A socket profile comes from `--socket` or from a stored `unix:` URL.
- **S5** A socket from `--socket` has no profile name, so the scheme rule is skipped for it.
- **S6** Headers carry ids. With a tenant and a backend given by name, the name is looked up once over a link with no tenant and no backend.
- **S8** The scheme rule: `https://` always, `unix://` with a socket path, `http://` only for `localhost`, `127.0.0.0/8` and `::1`. It is checked before anything is sent.

A connection to a socket or a remote URL has nothing to close; the project connection stops its runtime when it closes.

<!-- src: packages/cli/src/context/resolve-connection.ts:19-39, packages/cli/src/connections/socket-connection.ts:18-25, packages/cli/src/context/profile-url-problem.ts:1-28, packages/cli/src/connections/opened-connection.ts:3-7 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/context/resolve-connection.ts:15-40 -->

## Where to go next

- [Open the project connection](open-the-project-connection.md): the in-process case.
- [Look up a backend id](look-up-a-backend-id.md): turns a backend name into its id.
- [Send a request over a link](send-a-request-over-a-link.md): what the link does with a request.
- [Load the surface](load-the-surface.md): the first request most commands send.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
