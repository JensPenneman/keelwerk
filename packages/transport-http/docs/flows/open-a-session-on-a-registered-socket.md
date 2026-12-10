# Open a session on a registered socket

<!-- page: template=flow-page/1 head=a1eff492 -->

A handler passes the credentials of its first message to the host, which opens the session and checks it against the registration.

<!-- src: packages/transport-http/src/socket-session-of.ts:45-84 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Serve a registered socket](serve-a-registered-socket.md).

## Diagram

```mermaid
flowchart TD
  START(["A handler calls open with credentials"])
  S1{"The session opens?"}
  S2{"The session belongs to the registered app?"}
  S3{"The handler refuse allows the session?"}
  S4["Start the session check and the ping loop"]
  E1(["E1: passed through"])
  E2(["E2: core.not_found 404"])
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
  class E2 err
  class E1,E3 neutral
```

## Endings

| End | Result           | When                                                                                                              | The caller receives                                                                                                            | Proved by                                                                                                                                                   |
| --- | ---------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through` | The session cannot open: the credentials fail, the origin rule refuses, or a slot is full.                        | `open` answers `{ ok: false, error }`; the socket closes with the close code of the error's kind and the error code as reason. | [registered-socket.test.ts](../../test/registered-socket.test.ts): "a refused open closes with the code of its kind"                                        |
| E2  | `core.not_found` | The opened session belongs to another app than the registration.                                                  | `open` answers the error "There is no such endpoint."; the socket closes with the close code of `not_found`.                   | [registered-socket.test.ts](../../test/registered-socket.test.ts): "a session the first message opens meets the registration again: its refuse and its app" |
| E3  | `passed through` | The handler's `refuse` answers an error for the new session, for example a backend that turned the transport off. | `open` answers that error; the socket closes with the close code of its kind.                                                  | [registered-socket.test.ts](../../test/registered-socket.test.ts): "a session the first message opens meets the registration again: its refuse and its app" |
| E4  | `ok`             | Every check passes.                                                                                               | `open` answers `{ ok: true, value: session }`; the first-message timer is already stopped.                                     | [registered-socket.test.ts](../../test/registered-socket.test.ts): "a session the first message opens meets the registration again: its refuse and its app" |

<!-- src: packages/transport-http/src/socket-session-of.ts:66-84, packages/transport-http/src/socket-session-of.ts:30-43, packages/transport-http/test/registered-socket.test.ts:95, packages/transport-http/test/registered-socket.test.ts:182 -->

## Steps

- **S1** `open` takes the credentials of the first message (token, backend, tenant, API version). It runs the same session open, origin rule and slot as the hello of `keelwerk.live.v1`. A second call throws a `TypeError` "The socket was opened already."
- **S2** A session that moved to another app is refused, so a socket cannot reach an app it was not registered for.
- **S3** The handler's `refuse` is asked again for the new session, as it was for the upgrade.
- **S4** The host keeps the session checked and answers pings; a retired API version ends every subscription and closes the socket with 1000 `version_retired`.

<!-- src: packages/transport-http/src/socket-session-of.ts:13-23, packages/transport-http/src/socket-session-of.ts:66-83, packages/transport-http/src/open-socket-session.ts:49-61 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-http/src/socket-session-of.ts:54-130 -->

## Where to go next

- [Take a slot on a registered socket](take-a-slot-on-a-registered-socket.md): subscriptions and calls after the open.
- [Serve a registered socket](serve-a-registered-socket.md): the life of the socket.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
