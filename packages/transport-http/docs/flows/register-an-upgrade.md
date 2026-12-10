# Register an upgrade

<!-- page: template=flow-page/1 head=a1eff492 -->

A transport registers a WebSocket path and subprotocols for an app on the host; the host refuses a registration that could never be reached.

<!-- src: packages/transport-http/src/create-http-host.ts:186-188, packages/transport-http/src/register-upgrade.ts:12-47 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A transport calls host.upgrade"])
  S1{"Path starts with a slash?"}
  S2{"Path is under /_keelwerk?"}
  S3{"At least one subprotocol?"}
  S4{"The host serves every subprotocol?"}
  S5{"Path and subprotocol known for the app?"}
  S6["Store the registration"]
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: refused at set-up"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"yes"| E5
  S5 -->|"no"| S6
  S6 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6 ok
  class E1,E2,E3,E4,E5 neutral
```

## Endings

| End | Result              | When                                                                         | The caller receives                                                                                               | Proved by                                                                                                                                            |
| --- | ------------------- | ---------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | The path does not start with `/`.                                            | No HTTP answer; `upgrade()` throws a `TypeError`: "upgrade: the path '<path>' is not open to a transport."        | `packages/transport-http/src/register-upgrade.ts:23-29`                                                                                              |
| E2  | `refused at set-up` | The path is `/_keelwerk` or lies under it.                                   | No HTTP answer; `upgrade()` throws the same `TypeError`.                                                          | [upgrade-table.test.ts](../../test/upgrade-table.test.ts): "refuses a protocol no entry serves, a path under /_keelwerk and a repeated registration" |
| E3  | `refused at set-up` | The list of subprotocols is empty.                                           | No HTTP answer; `upgrade()` throws a `TypeError`: "upgrade: name at least one subprotocol."                       | `packages/transport-http/src/register-upgrade.ts:30-32`                                                                                              |
| E4  | `refused at set-up` | A subprotocol has no entry without a fixed path in the host's upgrade table. | No HTTP answer; `upgrade()` throws a `TypeError` that names the subprotocol.                                      | [upgrade-table.test.ts](../../test/upgrade-table.test.ts): "refuses a protocol no entry serves, a path under /_keelwerk and a repeated registration" |
| E5  | `refused at set-up` | The app has the same path registered for one of the subprotocols.            | No HTTP answer; `upgrade()` throws a `TypeError`: "upgrade: '<path>' is registered for this subprotocol already." | [upgrade-table.test.ts](../../test/upgrade-table.test.ts): "refuses a protocol no entry serves, a path under /_keelwerk and a repeated registration" |
| E6  | `ok`                | No check refuses the registration.                                           | No HTTP answer; the registration is kept for the app, and a second path for the same subprotocol is accepted.     | [upgrade-table.test.ts](../../test/upgrade-table.test.ts): "refuses a protocol no entry serves, a path under /_keelwerk and a repeated registration" |

<!-- src: packages/transport-http/src/register-upgrade.ts:23-46, packages/transport-http/test/upgrade-table.test.ts:25-42 -->

## Steps

- **S1** The path must start with `/`. A transport that registers a path the host could never match fails when it mounts.
- **S2** `/_keelwerk` and every path under it belong to the framework.
- **S3** A registration names `app`, `transport`, `path` and a list of `protocols` with at least one name.
- **S4** The host serves only the subprotocols `graphql-transport-ws` and `keelwerk.trpc.v1` on a path of a transport. `keelwerk.live.v1` has a fixed path, so no transport takes it.
- **S5** Two registrations of one app may share a path or a subprotocol, but not both.
- **S6** The registration joins the list of its app. An upgrade to its path with an offered subprotocol reaches the handler.

<!-- src: packages/transport-http/src/register-upgrade.ts:5-46, packages/transport-http/src/upgrade-table.ts:9-22, packages/transport-http/src/dispatch-upgrade.ts:53-76 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-http/src/register-upgrade.ts:12-47 -->

## Where to go next

- [Accept a registered socket](accept-a-registered-socket.md): an upgrade reaches the registered path.
- [Add a mount](add-a-mount.md): the same check for a route prefix.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
