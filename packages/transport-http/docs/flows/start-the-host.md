# Start the host

<!-- page: template=flow-page/1 head=a1eff492 -->

The runtime opens the host's TCP listener and operator socket, and learns the port and the socket path.

<!-- src: packages/transport-http/src/create-http-host.ts:190-216 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime starts the host"])
  S1{"A TCP listener is configured?"}
  S2{"The port binds?"}
  S3{"An operator socket is configured?"}
  S4["Choose the socket path"]
  S5{"The socket directory and path pass the checks?"}
  S6["Listen on the socket and restrict it to its owner"]
  E1(["E1: passed through"])
  E2(["E2: ok"])
  E3(["E3: passed through"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E4 ok
  class E1,E3 neutral
```

## Endings

| End | Result           | When                                                                                                                          | The caller receives                                                                                               | Proved by                                                                                                                                                                                                                 |
| --- | ---------------- | ----------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through` | The TCP server cannot bind the port.                                                                                          | No HTTP answer; `listen()` rejects with Node's error.                                                             | `packages/transport-http/src/create-http-host.ts:32-40`                                                                                                                                                                   |
| E2  | `ok`             | No operator socket is configured.                                                                                             | No HTTP answer; `listen()` resolves with the `port` of the TCP listener, or with nothing when none is configured. | [protocol.test.ts](../../test/protocol.test.ts): "answers the same request over a TCP port"                                                                                                                               |
| E3  | `passed through` | The socket's directory is a link or has the wrong owner or mode, or its path holds a file that is no socket or a live socket. | No HTTP answer; `listen()` rejects with an error that names the directory or path.                                | [protocol.test.ts](../../test/protocol.test.ts): "refuses an operator socket directory that is a symbolic link"; [protocol.test.ts](../../test/protocol.test.ts): "refuses an operator socket directory that is not 0700" |
| E4  | `ok`             | The operator socket is configured and passes its checks.                                                                      | No HTTP answer; `listen()` resolves with `operatorSocket`, and with `port` when a TCP listener runs.              | [protocol.test.ts](../../test/protocol.test.ts): "answers over the operator socket, which is 0600 in a 0700 directory and the only place that sets local.socket"                                                          |

<!-- src: packages/transport-http/src/create-http-host.ts:193-199, packages/transport-http/src/create-http-host.ts:32-40, packages/transport-http/src/create-http-host.ts:201-215, packages/transport-http/src/operator-socket.ts:21-51, packages/transport-http/test/protocol.test.ts:78, packages/transport-http/test/protocol.test.ts:127, packages/transport-http/test/protocol.test.ts:138, packages/transport-http/test/protocol.test.ts:88 -->

## Steps

- **S1** The TCP listener exists only when the option `listen` is given. Without it the host serves `host.fetch` and the operator socket only.
- **S2** The host binds `listen.port` on `listen.hostname`, default `127.0.0.1`. A port of `0` picks a free port, and the answer carries the port bound.
- **S3** The operator socket is the `socket` the deployment's `operator` setting names. It is the only place that sets `local.socket`.
- **S4** A configured path of at most 100 bytes is used as it is. A longer one becomes `<fallback directory>/<first 16 hexadecimal characters of its SHA-256>.sock`; the fallback directory defaults to `<tmpdir>/keelwerk-<uid>`.
- **S5** A directory made here gets mode `0700`; one that exists must be a real directory, owned by this user, with mode `0700`, because connecting to the socket is operator access. A stale socket file is removed. A path that is no socket, or a socket another process uses, is refused.
- **S6** The socket listens, then its file gets mode `0600`.

<!-- src: packages/transport-http/src/create-http-host.ts:193-199, packages/transport-http/src/http-host-options.ts:6-12, packages/transport-http/src/operator-socket-path.ts:6-19, packages/transport-http/src/operator-socket.ts:12-51, packages/transport-http/src/secure-operator-socket.ts:3-5, packages/transport-http/test/protocol.test.ts:115 -->

## Settings and limits

- `listen`: option of `httpHost`, `{ port, hostname }`, no default; the TCP listener. `hostname` defaults to `127.0.0.1`.
- At most 100 bytes in the path of the operator socket before the fallback path replaces it.

<!-- src: packages/transport-http/src/http-host-options.ts:6-12, packages/transport-http/src/operator-socket-path.ts:6-15 -->

## Where to go next

- [Stop the host](stop-the-host.md): the runtime ends the host.
- [Check the host options](check-the-host-options.md): the options the host starts with.
- [Handle a request at the host](handle-a-request-at-the-host.md): every request the listeners take.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
