# Route the request

<!-- page: template=flow-page/1 head=a1eff492 -->

The host removes the tenant prefix, answers a preflight, applies the cross-site check and sends the request to an upgrade, a protocol endpoint or a mounted route.

<!-- src: packages/transport-http/src/serve-request.ts:271-277, packages/transport-http/src/serve-request.ts:291-293, packages/transport-http/src/serve-request.ts:302-311, packages/transport-http/src/serve-request.ts:322-340 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Choose the API version](choose-the-api-version.md).

## Diagram

```mermaid
flowchart TD
  START(["The opened session receives the request"])
  S1["Remove tenant prefix, match route"]
  S2{"Preflight request?"}
  S3{"Origin check passes?"}
  S4{"Upgrade request?"}
  S5[["Upgrade to a WebSocket"]]
  S6{"Path under /_keelwerk/v1?"}
  S7[["Choose the protocol endpoint"]]
  S8{"Path under /_keelwerk?"}
  S9{"Mounted route covers the path?"}
  S10{"HEAD the route counts as a stream?"}
  S11["Run the mounted route"]
  S12{"Stream answered to a plain request?"}
  S13{"Endpoint run threw a non-keelwerk error?"}
  E1(["E1: ok 204"])
  E2(["E2: core.csrf 403"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.not_found 404"])
  E5(["E5: core.unsupported 405"])
  E6(["E6: core.internal 500"])
  E7(["E7: core.internal 500"])
  E8(["E8: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S13
  S6 -->|"yes"| S7
  S6 -->|"no"| S8
  S7 --> S13
  S8 -->|"yes"| E3
  S8 -->|"no"| S9
  S9 -->|"no"| E4
  S9 -->|"yes"| S10
  S10 -->|"yes"| E5
  S10 -->|"no"| S11
  S11 --> S12
  S12 -->|"yes"| E6
  S12 -->|"no"| S13
  S13 -->|"yes"| E7
  S13 -->|"no"| E8
  click S5 href "upgrade-to-a-websocket.md"
  click S7 href "choose-the-protocol-endpoint.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E8 neutral
  class E1 ok
  class E2,E3,E4,E5,E6,E7 err
  class S5,S7 link
```

Links in the diagram: [Upgrade to a WebSocket](upgrade-to-a-websocket.md), [Choose the protocol endpoint](choose-the-protocol-endpoint.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The request is a preflight: an `OPTIONS` request with `Access-Control-Request-Method`. | 204 with no body, before the origin check and without running any action. | [browser.test.ts](../../packages/transport-http/test/browser.test.ts): "answers a preflight without invoking anything" |
| E2 | `core.csrf` | A cookie request that changes state or streams lacks an allowed `Origin` and same-origin fetch metadata. | 403 with the message "The request failed the cross-site request check." | [browser.test.ts](../../packages/transport-http/test/browser.test.ts): "refuses a cookie-authenticated unsafe request without or with a foreign origin"; [subscribe-origin.test.ts](../../packages/transport-http/test/subscribe-origin.test.ts): "a cookie GET without Origin is 403 core.csrf" |
| E3 | `core.not_found` | A path under `/_keelwerk` lies outside `/_keelwerk/v1`. | 404 with the message "There is no such endpoint." | [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "answers not_found for any other /_keelwerk path, even with a / mount" |
| E4 | `core.not_found` | No mount of the session's app covers the path. | 404 with the message "There is no route for this path." | [mounts.test.ts](../../packages/transport-http/test/mounts.test.ts): "answers 404 for a path no mount of the session app covers, and for other apps" |
| E5 | `core.unsupported` | The request is `HEAD` and the mounted route counts it as a stream. | 405 with the `Allow` list `GET, POST, PUT, PATCH, DELETE, OPTIONS, QUERY` and the message "The host does not serve HEAD on a stream."; no slot is taken and the route does not run. | [mounted-stream-head.test.ts](../../packages/transport-http/test/mounted-stream-head.test.ts): "in process: the host answers 405 with its Allow list, runs no route and keeps no slot" |
| E6 | `core.internal` | A mounted route answers a stream to a request that was not counted as a stream. | 500 with the message "A route answered a stream to a request it did not count as one." | none |
| E7 | `core.internal` | The upgrade, the protocol endpoint or the mounted route throws an error that is not a keelwerk error. | 500 with the message "The request failed."; a keelwerk error keeps its own code. | [mounts.test.ts](../../packages/transport-http/test/mounts.test.ts): "answers a handler that throws with a redacted 500"; [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "answers 500 and logs it once" |
| E8 | `continues` | The route answers without a non-keelwerk error. | No answer is sent here; the request goes on to its endpoint or mounted transport. | none |

<!-- src: packages/transport-http/src/serve-request.ts:291-293, packages/transport-http/test/browser.test.ts:204, packages/transport-http/src/origin-check.ts:31-37, packages/core/src/errors/core-error-codes.ts:27, packages/transport-http/test/browser.test.ts:128, packages/transport-http/test/browser.test.ts:142, packages/transport-http/test/subscribe-origin.test.ts:20, packages/transport-http/src/serve-request.ts:329-335, packages/transport-http/test/errors.test.ts:188, packages/transport-http/src/serve-request.ts:63-71, packages/transport-http/test/mounts.test.ts:107, packages/transport-http/src/serve-request.ts:141-149, packages/transport-http/src/serve-request.ts:337-339, packages/core/src/http/as-keelwerk-error.ts:5-9, packages/transport-http/test/mounts.test.ts:114, packages/transport-http/test/errors.test.ts:249, packages/transport-http/src/serve-request.ts:130-132, packages/transport-http/test/mounted-stream-head.test.ts:37 -->

## Steps

- **S1** The session's tenant prefix is removed. A path is matched to a route only when it is not reserved, and a REST match sets the problem base.
- **S2** The allowed origins are recorded for CORS first. A preflight is answered after the session opens and before the origin check.
- **S3** A cookie request that changes state or streams needs an allowed `Origin` or `Sec-Fetch-Site: same-origin`; other requests pass.
- **S4** An upgrade request is dispatched before the protocol paths and before the mounted routes.
- **S5** The upgrade is judged on the linked page.
- **S6** A path under `/_keelwerk/v1` is a protocol path, checked before the other reserved paths and the mounted routes.
- **S7** The protocol endpoint is chosen on the linked page.
- **S8** A path under `/_keelwerk` outside the protocol base is answered 404.
- **S9** A mount of the session's app that covers the path is matched.
- **S10** A `HEAD` request that the route counts as a stream is answered 405 with the `Allow` list: it has no reader for a stream, so the host takes no slot and the route does not run.
- **S11** The handler gets the session, carrier, request id, the path below the prefix and the base path. The route's stream predicate decides once; its default is `Accept: text/event-stream`.
- **S12** A response that is a stream, for a request not counted as one, is cancelled and refused.
- **S13** One catch wraps the upgrade, the protocol endpoint and the mounted route: an error that is not a keelwerk error becomes `core.internal`.

<!-- src: packages/transport-http/src/serve-request.ts:271-282, packages/transport-http/src/serve-request.ts:283-301, packages/transport-http/src/origin-check.ts:23-37, packages/transport-http/src/serve-request.ts:322-340, packages/transport-http/src/serve-request.ts:63-124, packages/transport-http/src/serve-request.ts:141-149, packages/core/src/http/as-keelwerk-error.ts:5-9, packages/transport-http/src/serve-request.ts:130-132 -->

## Settings and limits

- Allowed origins: taken from the deployment for the session and for the matched route's transport.

<!-- src: packages/transport-http/src/serve-request.ts:283-290 -->

## Where to go next

- [Upgrade to a WebSocket](upgrade-to-a-websocket.md): an upgrade request, before the protocol paths.
- [Choose the protocol endpoint](choose-the-protocol-endpoint.md): a path under the protocol base.
- [Read the invoke request](read-the-invoke-request.md): the invoke path reads its body next.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
