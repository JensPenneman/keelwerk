# Create a client

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller passes a URL and options to `createRemoteClient`; the scheme of the URL and the socket of a `unix://` URL decide whether the client is built.

<!-- src: packages/client/src/create-remote-client.ts:107-146 -->

Reached from: [Client flows](README.md), [@keelwerk/client](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller calls createRemoteClient"])
  S1{"URL scheme is http, https or unix?"}
  S2{"Unix URL without a fetch?"}
  S3{"Unix URL with the websocket carrier?"}
  S4{"Fetch socket differs from the URL socket?"}
  S5["Build the client over the origin"]
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result              | When                                                            | The caller receives                                                                         | Proved by                                                                                                                                                |
| --- | ------------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | The URL does not start with `http://`, `https://` or `unix://`. | A `TypeError`: "The client url must start with http://, https:// or unix:// (got the URL)." | [remote-client.test.ts](../../test/remote-client.test.ts): "checks the url"                                                                              |
| E2  | `refused at set-up` | A `unix://` URL comes without a `fetch`.                        | A `TypeError` that names `unixSocketFetch`.                                                 | [remote-client.test.ts](../../test/remote-client.test.ts): "checks the url"                                                                              |
| E3  | `refused at set-up` | A `unix://` URL is used with `live: 'websocket'`.               | A `TypeError`: "The websocket carrier cannot reach a unix:// url: use live: "sse"."         | none                                                                                                                                                     |
| E4  | `refused at set-up` | The fetch talks to a socket other than the one the URL names.   | A `TypeError` that names both sockets.                                                      | [protocol-edges.test.ts](../../test/protocol-edges.test.ts): "refuses a unix:// url whose socket differs from the fetch"                                 |
| E5  | `ok`                | Every check passes.                                             | The client, an `AppClient`. The surface is read at the first use of the client.             | [remote-client.test.ts](../../test/remote-client.test.ts): "sends the version, the client name, the credential and the selectors, and as() rebinds them" |

<!-- src: packages/client/src/create-remote-client.ts:108-144, packages/client/src/create-surface-cache.ts:16-32 -->

## Steps

- **S1** The URL is read by its scheme; `http`, `https` and `unix` are accepted. Trailing slashes of an `http(s)` URL are cut.
- **S2** A `unix://` URL needs the `fetch` of `@keelwerk/client/unix-socket`.
- **S3** The WebSocket carrier cannot reach a `unix://` URL; the client refuses it at creation.
- **S4** When the `fetch` carries a socket path, it must be the one the URL names.
- **S5** The state holds the origin, the API version, the fetch, the retry policy and the options given; no request is sent.

<!-- src: packages/client/src/create-remote-client.ts:107-144, packages/client/src/client-origin.ts:6-18 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/client/src/create-remote-client.ts:107-146 -->

## Where to go next

- [Call an action](call-an-action.md): calls made on the client.
- [Client flows](README.md): every flow of this package.
- [@keelwerk/client](../../README.md): what the package adds and how to use it.
