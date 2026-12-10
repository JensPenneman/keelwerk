# Read the client address behind a proxy

<!-- page: template=flow-page/1 head=a1eff492 -->

The host names the client address of a request on a socket: the peer's address, or the address a trusted proxy forwards.

<!-- src: packages/transport-http/src/socket-facts.ts:40-79, packages/transport-http/src/trusted-proxies.ts:44-97 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Handle a request at the host](handle-a-request-at-the-host.md).

## Diagram

```mermaid
flowchart TD
  START(["A request arrives on a socket"])
  S1{"The socket is the operator socket?"}
  S2{"A header is present and the peer is trusted?"}
  S3{"The next entry from the right is an address?"}
  S4{"The entry is a trusted proxy?"}
  S5{"Entries are left?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  E5(["E5: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"yes"| S3
  S5 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4,E5 ok
```

## Endings

| End | Result | When                                                                                  | The caller receives                                                                                                         | Proved by                                                                                                                                                                                                                                                                          |
| --- | ------ | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | The request came over the operator socket.                                            | The remote address is `unix` with port 0; the connection is operator access.                                                | `packages/transport-http/src/socket-facts.ts:46-53`                                                                                                                                                                                                                                |
| E2  | `ok`   | The request has no `x-forwarded-for` header, or its peer is outside `trustedProxies`. | The peer's own address, without a zone and in the standard form; a peer that was never known is the shared unknown address. | [trusted-proxies.test.ts](../../test/trusted-proxies.test.ts): "does not trust a peer outside the ranges"; [reset-peer-address.test.ts](../../test/reset-peer-address.test.ts): "is no trusted proxy when the peer is unknown, so its forwarding header is not read"               |
| E3  | `ok`   | The walk meets an entry that is no address before it finds an untrusted one.          | The peer's own address; a zone suffix or a malformed port or bracket makes an entry no address.                             | [trusted-proxies.test.ts](../../test/trusted-proxies.test.ts): "falls back to the peer when the header is not an address chain"; [trusted-proxies.test.ts](../../test/trusted-proxies.test.ts): "takes a malformed entry with a port or brackets as no address: the socket counts" |
| E4  | `ok`   | The walk meets an address that is no trusted proxy.                                   | That address as the client address, with a port or brackets removed and in the standard form.                               | [trusted-proxies.test.ts](../../test/trusted-proxies.test.ts): "takes the first untrusted address from the right"                                                                                                                                                                  |
| E5  | `ok`   | Every entry of the chain is a trusted proxy.                                          | The first entry of the chain as the client address.                                                                         | `packages/transport-http/src/trusted-proxies.ts:94`                                                                                                                                                                                                                                |

<!-- src: packages/transport-http/src/socket-facts.ts:46-53, packages/transport-http/src/socket-facts.ts:67-75, packages/transport-http/src/trusted-proxies.ts:78-95, packages/transport-http/src/trusted-proxies.ts:16-42, packages/transport-http/test/trusted-proxies.test.ts:5, packages/transport-http/test/trusted-proxies.test.ts:9, packages/transport-http/test/trusted-proxies.test.ts:16, packages/transport-http/test/trusted-proxies.test.ts:20, packages/transport-http/test/trusted-proxies.test.ts:79, packages/transport-http/test/reset-peer-address.test.ts:87 -->

## Steps

- **S1** The operator socket has no network peer, so it never reads a forwarding header.
- **S2** The list `trustedProxies` is empty by default, so the header is ignored unless the deployment names its proxies. The peer is read when the connection opens, so a client that resets the connection is still charged to its real address.
- **S3** An entry is a bare IPv4 or IPv6 address, `a.b.c.d:port`, `[v6]`, `[v6]:port`, or an IPv6 address ending in a dotted quad and a port. A bare IPv6 address is never split into an address and a port.
- **S4** The walk goes from the right, the entry the nearest proxy added, and stops at the first address no trusted range holds.
- **S5** The walk continues to the left while the entries are trusted proxies.

<!-- src: packages/transport-http/src/socket-facts.ts:46-53, packages/transport-http/src/trusted-proxies.ts:56-61, packages/transport-http/src/socket-facts.ts:65-69, packages/transport-http/src/trusted-proxies.ts:9-16, packages/transport-http/src/trusted-proxies.ts:84-94, packages/transport-http/test/trusted-proxies.test.ts:65 -->

## Settings and limits

- `trustedProxies`: option of `httpHost`, list of CIDR ranges or bare addresses, default empty; the peers whose `x-forwarded-for` names the client.

<!-- src: packages/transport-http/src/http-host-options.ts:13-14, packages/transport-http/src/trusted-proxies.ts:56-61 -->

## Where to go next

- [Name the client address of fetch](name-the-client-address-of-fetch.md): the address without a port.
- [Check the host options](check-the-host-options.md): a bad range fails when the deployment is defined.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
