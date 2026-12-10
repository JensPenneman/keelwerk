# Name the client address of fetch

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller of `host.fetch` handles a request without a port and names the client address itself; a request header never does.

<!-- src: packages/transport-http/src/host-fetch.ts:5-25, packages/transport-http/src/socket-facts.ts:55-61 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller calls host.fetch"])
  S1{"A remote address is given?"}
  S2{"It is an IP address without a zone?"}
  S3["Put it in the standard form"]
  E1(["E1: refused at set-up"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  START --> S1
  S1 -->|"no"| E3
  S1 -->|"yes"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 neutral
```

## Endings

| End | Result              | When                                                                                    | The caller receives                                                                                                                               | Proved by                                                                                                                                                                                                                           |
| --- | ------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | `options.remoteAddress` is not an IP address, or carries a zone suffix such as `%eth0`. | The promise rejects with a `TypeError`: "host.fetch: remoteAddress '<address>' is not an IP address without a zone."; the request is not handled. | [host-fetch-address.test.ts](../../test/host-fetch-address.test.ts): "refuses an address with a zone suffix"; [host-fetch-address.test.ts](../../test/host-fetch-address.test.ts): "refuses a remote address that is no IP address" |
| E2  | `ok`                | `options.remoteAddress` is a valid IP address.                                          | The request is handled; the session sees the address in the standard form: IPv6 in lower case and compressed, an IPv4-mapped address as IPv4.     | [host-fetch-address.test.ts](../../test/host-fetch-address.test.ts): "puts the address in one standard form"                                                                                                                        |
| E3  | `ok`                | No remote address is given.                                                             | The request is handled; the session sees the loopback address `127.0.0.1`.                                                                        | [host-fetch-address.test.ts](../../test/host-fetch-address.test.ts): "reports the loopback as the client address when its caller names none"                                                                                        |

<!-- src: packages/transport-http/src/host-fetch.ts:16-23, packages/transport-http/src/normalize-address.ts:8-16, packages/transport-http/src/socket-facts.ts:55-61, packages/transport-http/test/host-fetch-address.test.ts:10, packages/transport-http/test/host-fetch-address.test.ts:24, packages/transport-http/test/host-fetch-address.test.ts:38, packages/transport-http/test/host-fetch-address.test.ts:57 -->

## Steps

- **S1** `options.remoteAddress` is the only source of the address. A request header such as `x-forwarded-for` is never read, even when the deployment trusts the loopback.
- **S2** `isIP` must read the text as an address, and the text must hold no `%`.
- **S3** One client is one stored address, so the same client counts once against the stream bounds however its address is written.

<!-- src: packages/transport-http/src/host-fetch.ts:5-11, packages/transport-http/src/normalize-address.ts:8-16, packages/transport-http/test/host-fetch-address.test.ts:49 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/transport-http/src/host-fetch.ts:12-25 -->

## Where to go next

- [Read the client address behind a proxy](read-the-client-address-behind-a-proxy.md): the address of a request on a socket.
- [Handle a request at the host](handle-a-request-at-the-host.md): what the request meets next.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
