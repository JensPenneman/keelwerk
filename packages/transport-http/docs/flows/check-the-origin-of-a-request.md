# Check the origin of a request

<!-- page: template=flow-page/1 head=a1eff492 -->

A request that can change state, or open a stream, and signs in with a cookie must come from an allowed site; otherwise the host refuses it.

<!-- src: packages/transport-http/src/origin-check.ts:7-38 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Route the request](../../../../docs/concepts/route-the-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A request reaches the origin check"])
  S1{"Request is exempt from the check?"}
  S2{"Origin header present?"}
  S3{"Origin is allowed?"}
  S4{"Sec-Fetch-Site is same-origin?"}
  E1(["E1: continues"])
  E2(["E2: continues"])
  E3(["E3: core.csrf 403"])
  E4(["E4: continues"])
  E5(["E5: core.csrf 403"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S4
  S3 -->|"yes"| E2
  S3 -->|"no"| E3
  S4 -->|"yes"| E4
  S4 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3,E5 err
  class E1,E2,E4 neutral
```

## Endings

| End | Result      | When                                                                                                         | The caller receives                            | Proved by                                                                                                                                                                                                                            |
| --- | ----------- | ------------------------------------------------------------------------------------------------------------ | ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `continues` | The method is `GET` or `HEAD` and the request is no stream, or it has no cookie, a bearer token or a ticket. | Nothing yet; the request goes on to its route. | [browser.test.ts](../../test/browser.test.ts): "does not check bearer requests, requests without cookies, or safe methods"; [subscribe-origin.test.ts](../../test/subscribe-origin.test.ts): "bearer and ticket requests are exempt" |
| E2  | `continues` | The `Origin` is one of the tenant's allowed origins, or names the request's own host.                        | Nothing yet; the request goes on to its route. | [subscribe-origin.test.ts](../../test/subscribe-origin.test.ts): "an Origin of the tenant, or Sec-Fetch-Site same-origin, opens"                                                                                                     |
| E3  | `core.csrf` | The `Origin` is not allowed.                                                                                 | 403 with `core.csrf`.                          | [subscribe-origin.test.ts](../../test/subscribe-origin.test.ts): "another site is 403, even with Sec-Fetch-Site cross-site and an Origin it chose"                                                                                   |
| E4  | `continues` | No `Origin` is sent and `Sec-Fetch-Site` is `same-origin`.                                                   | Nothing yet; the request goes on to its route. | [subscribe-origin.test.ts](../../test/subscribe-origin.test.ts): "an Origin of the tenant, or Sec-Fetch-Site same-origin, opens"                                                                                                     |
| E5  | `core.csrf` | No `Origin` is sent and `Sec-Fetch-Site` is not `same-origin`.                                               | 403 with `core.csrf`.                          | [subscribe-origin.test.ts](../../test/subscribe-origin.test.ts): "a cookie GET without Origin is 403 core.csrf"                                                                                                                      |

<!-- src: packages/transport-http/src/origin-check.ts:22-30, packages/transport-http/src/origin-check.ts:31-37, packages/transport-http/test/browser.test.ts:163, packages/transport-http/test/subscribe-origin.test.ts:45, packages/transport-http/test/subscribe-origin.test.ts:26, packages/transport-http/test/subscribe-origin.test.ts:35, packages/transport-http/test/subscribe-origin.test.ts:20 -->

## Steps

- **S1** A request is exempt when it is a safe method that is no stream, carries no `cookie` header, carries a bearer token, or carries a ticket. A subscribe request, a live request and a WebSocket upgrade count as streams, so `GET` does not exempt them.
- **S2** The host reads the `Origin` header.
- **S3** An origin is allowed when it matches one of the tenant's allowed origins, or when its host equals the request's host and the scheme is `https`, the request itself is plain HTTP, or the host is `localhost`, `127.0.0.1` or `[::1]`. An unparseable origin, `null` and a scheme other than `http` or `https` are refused.
- **S4** Browsers send `Sec-Fetch-Site: same-origin` for requests from the same site.

<!-- src: packages/transport-http/src/origin-check.ts:5-30, packages/transport-http/src/is-allowed-origin.ts:1-27, packages/transport-http/src/origin-check.ts:37 -->

## Settings and limits

- The allowed origins are the tenant's domains plus the transport's `cors` setting, which the runtime hands the host.

<!-- src: packages/transport-http/src/http-host-deps.ts:30-32 -->

## Where to go next

- [Route the request](../../../../docs/concepts/route-the-request.md): the check runs while the host routes a request.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
