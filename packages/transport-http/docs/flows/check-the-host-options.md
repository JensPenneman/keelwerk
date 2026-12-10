# Check the host options

<!-- page: template=flow-page/1 head=a1eff492 -->

When the deployment is defined, `httpHost` checks its options and fills the listener defaults, so a bad range or limit fails before the host starts.

<!-- src: packages/transport-http/src/http-host.ts:9-22, packages/transport-http/src/host-bounds.ts:8-57 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A deployment calls httpHost"])
  S1{"Every trusted proxy is a CIDR range?"}
  S2{"Size limits are positive integers?"}
  S3{"Time limits are integers in range?"}
  S4["Fill the defaults"]
  S5{"Headers timeout within request timeout?"}
  S6{"Body budget holds one body?"}
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: refused at set-up"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6 ok
  class E1,E2,E3,E4,E5 neutral
```

## Endings

| End | Result              | When                                                                                                          | The caller receives                                                                                                   | Proved by                                                                                                                                                                                             |
| --- | ------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | An entry of `trustedProxies` is not an IP address or a CIDR range of the right length.                        | No HTTP answer; `httpHost` throws a `TypeError`: "trustedProxies: '<range>' is not a CIDR range."                     | [trusted-proxies.test.ts](../../test/trusted-proxies.test.ts): "takes a bare address as a single host and rejects bad ranges"                                                                         |
| E2  | `refused at set-up` | `maxBodyBytes`, `maxConnections`, `maxHeaderBytes` or `maxBodyBytesInFlight` is not an integer of at least 1. | No HTTP answer; `httpHost` throws a `TypeError` that names the option: "httpHost: <name> must be a positive integer." | [host-bounds.test.ts](../../test/host-bounds.test.ts): "refuses %s = %s"                                                                                                                              |
| E3  | `refused at set-up` | A time limit is not an integer from 1 to 2147483647.                                                          | No HTTP answer; `httpHost` throws a `TypeError` that names the option and "at most 2147483647".                       | [host-bounds.test.ts](../../test/host-bounds.test.ts): "refuses a time limit above 2147483647 in %s"                                                                                                  |
| E4  | `refused at set-up` | `headersTimeoutMs` is above `requestTimeoutMs`, given or by default.                                          | No HTTP answer; `httpHost` throws a `TypeError`: "httpHost: headersTimeoutMs must not be above requestTimeoutMs."     | [host-bounds.test.ts](../../test/host-bounds.test.ts): "refuses headersTimeoutMs above requestTimeoutMs, given or by default"                                                                         |
| E5  | `refused at set-up` | `maxBodyBytesInFlight` is below `maxBodyBytes`.                                                               | No HTTP answer; `httpHost` throws a `TypeError`: "httpHost: maxBodyBytesInFlight must be at least maxBodyBytes."      | [host-bounds.test.ts](../../test/host-bounds.test.ts): "refuses maxBodyBytesInFlight below maxBodyBytes"                                                                                              |
| E6  | `ok`                | Every option passes.                                                                                          | No HTTP answer; `httpHost` answers the entry that provides `contracts.httpHost`, and the bounds hold their defaults.  | [host-bounds.test.ts](../../test/host-bounds.test.ts): "fills every default: 1 MiB body, 11,024 connections, 10 s headers, 60 s request, 5 s keep-alive, 1 s check, 16 KiB headers, 64 MiB in flight" |

<!-- src: packages/transport-http/src/trusted-proxies.ts:61-72, packages/transport-http/src/host-bounds.ts:13-23, packages/transport-http/src/host-bounds.ts:24-36, packages/transport-http/src/host-bounds.ts:50-55, packages/transport-http/src/http-host.ts:13-21, packages/transport-http/test/trusted-proxies.test.ts:24, packages/transport-http/test/host-bounds.test.ts:19, packages/transport-http/test/host-bounds.test.ts:60-74, packages/transport-http/test/host-bounds.test.ts:87, packages/transport-http/test/host-bounds.test.ts:96 -->

## Steps

- **S1** `trustedProxies` takes CIDR ranges; a bare address is a single host. The list is empty by default, so forwarding headers are ignored.
- **S2** An option left out is not checked. A given value must be an integer of at least 1.
- **S3** `headersTimeoutMs`, `requestTimeoutMs`, `keepAliveTimeoutMs` and `timeoutCheckMs` hold milliseconds, at most `2147483647`.
- **S4** Every option left out takes its default. The default body budget is the larger of 64 MiB and 4 times `maxBodyBytes`.
- **S5** A default headers timeout of 10 seconds is lowered to `requestTimeoutMs` when that is lower; a given one above `requestTimeoutMs` is refused.
- **S6** The budget for bodies read at once must hold at least one largest body. The host builds the same bounds again when it is created.

<!-- src: packages/transport-http/src/trusted-proxies.ts:56-72, packages/transport-http/src/host-bounds.ts:19-36, packages/transport-http/src/host-bounds.ts:37-49, packages/transport-http/src/create-http-host.ts:95 -->

## Settings and limits

- `maxBodyBytes`: option of `httpHost`, positive integer, default `1048576`; the largest request body.
- `maxConnections`: option of `httpHost`, positive integer, default `live.maxStreams` plus `1024`.
- `headersTimeoutMs`: option of `httpHost`, `1` to `2147483647`, default `10000` or `requestTimeoutMs` when that is lower.
- `requestTimeoutMs`: option of `httpHost`, `1` to `2147483647`, default `60000`; at least `headersTimeoutMs`.
- `keepAliveTimeoutMs` default `5000`, `timeoutCheckMs` default `1000`, `maxHeaderBytes` default `16384`, `maxBodyBytesInFlight` default the larger of `67108864` and 4 times `maxBodyBytes`.

<!-- src: packages/transport-http/src/host-bounds.ts:37-49, packages/transport-http/src/default-max-body-bytes.ts:1 -->

## Where to go next

- [Start the host](start-the-host.md): the listeners that use the bounds.
- [Read a request body within its limits](read-a-request-body-within-its-limits.md): the body limits at work.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
