# Hold a stream slot for a route

<!-- page: template=flow-page/1 head=a1eff492 -->

A mounted route that streams runs only while the caller holds a stream slot; the host gives the slot back when the stream ends. A `HEAD` request opens no stream: it has no reader for one, so the host refuses it before it takes a slot.

<!-- src: packages/transport-http/src/with-stream-slot.ts:10-31, packages/transport-http/src/take-stream-slot.ts:4-27, packages/transport-http/src/serve-request.ts:130-132, packages/transport-http/src/serve-request.ts:136-139 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Route the request](../../../../docs/concepts/route-the-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A route counted as a stream is served"])
  S1{"The request is HEAD?"}
  S2{"The host's bounds have room?"}
  S3{"The deployment's bound has room?"}
  S4["Run the route with the stop signal"]
  S5{"The route throws?"}
  S6{"The answer has a body?"}
  S7{"The client has left?"}
  S8{"The host serves the stream itself?"}
  S9[["End a stream the host serves"]]
  E1(["E1: core.unsupported 405"])
  E2(["E2: core.quota_exceeded 429"])
  E3(["E3: core.concurrency_limited 429"])
  E4(["E4: passed through"])
  E5(["E5: ok"])
  E6(["E6: ok"])
  E7(["E7: ok"])
  E8(["E8: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"yes"| E6
  S7 -->|"no"| S8
  S8 -->|"yes"| E7
  S8 -->|"no"| S9
  S9 --> E8
  click S9 href "end-a-stream-the-host-serves.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5,E6,E7,E8 ok
  class E1,E2,E3 err
  class E4 neutral
  class S9 link
```

Links in the diagram: [End a stream the host serves](end-a-stream-the-host-serves.md).

## Endings

| End | Result                     | When                                                                                                                   | The caller receives                                                                                                                                                                 | Proved by                                                                                                                                                                                            |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unsupported`         | The request is `HEAD`.                                                                                                 | 405 with the `Allow` list `GET, POST, PUT, PATCH, DELETE, OPTIONS, QUERY` and the message "The host does not serve HEAD on a stream."; no slot is taken and the route does not run. | [mounted-stream-head.test.ts](../../test/mounted-stream-head.test.ts): "in process: the host answers 405 with its Allow list, runs no route and keeps no slot"                                       |
| E2  | `core.quota_exceeded`      | A bound of the host is full: streams of the principal, of the tenant, anonymous streams of the tenant, or all streams. | 429: "Too many streams are open." The route does not run.                                                                                                                           | [subscribe.test.ts](../../test/subscribe.test.ts): "the 21st stream of a principal is 429 core.quota_exceeded"                                                                                       |
| E3  | `core.concurrency_limited` | The deployment-wide limit on a tenant's live connections refuses; the host's own slot goes back.                       | 429 with `Retry-After: 1`. The route does not run.                                                                                                                                  | [connection-quota.test.ts](../../test/connection-quota.test.ts): "past core.liveConnections a stream is refused with core.concurrency_limited, and the stream the host counted for it is given back" |
| E4  | `passed through`           | The route throws.                                                                                                      | The route's error goes on unchanged; the slot is free.                                                                                                                              | [mounted-sse-stream.test.ts](../../test/mounted-sse-stream.test.ts): "a route that refuses before it serves, or throws, holds no slot once its answer is read"                                       |
| E5  | `ok`                       | The route answers with no body.                                                                                        | The route's answer as it is; the slot is free at once.                                                                                                                              | [mounted-stream-life.test.ts](../../test/mounted-stream-life.test.ts): "a counted answer without a body takes no wait and frees the slot"                                                            |
| E6  | `ok`                       | The request is aborted while the route runs.                                                                           | The route's answer; its body is cancelled and the slot is free.                                                                                                                     | `packages/transport-http/src/with-stream-slot.ts:86-89`, `packages/transport-http/src/with-stream-slot.ts:104-108`                                                                                   |
| E7  | `ok`                       | The route answers through the host's own server-sent event stream.                                                     | The answer with the body wrapped; the slot is held until the body ends.                                                                                                             | [mounted-sse-stream.test.ts](../../test/mounted-sse-stream.test.ts): "a mounted stream holds the one stream slot and gives it back when the body is cancelled"                                       |
| E8  | `ok`                       | The route answers with a body of its own.                                                                              | The route's status and headers with a wrapped body that the host ends.                                                                                                              | [mounted-stream.test.ts](../../test/mounted-stream.test.ts): "a mounted event-stream response holds a stream slot until its body ends or is cancelled"                                               |

<!-- src: packages/transport-http/src/serve-request.ts:130-132, packages/transport-http/src/create-stream-limits.ts:55-62, packages/transport-http/src/take-stream-slot.ts:15-25, packages/transport-http/src/with-stream-slot.ts:39-47, packages/transport-http/src/with-stream-slot.ts:92-109, packages/transport-http/src/with-stream-slot.ts:157, packages/transport-http/src/with-stream-slot.ts:183, packages/transport-http/test/mounted-stream-head.test.ts:37, packages/transport-http/test/subscribe.test.ts:247, packages/transport-http/test/connection-quota.test.ts:46, packages/transport-http/test/mounted-sse-stream.test.ts:146, packages/transport-http/test/mounted-stream-life.test.ts:207, packages/transport-http/test/mounted-sse-stream.test.ts:101, packages/transport-http/test/mounted-stream.test.ts:44 -->

## Steps

- **S1** A `HEAD` request opens no stream: it has no reader for one. After the origin check the host answers it 405 with its `Allow` list, before it takes a slot, and the route does not run; a `HEAD` the route does not count goes on as any other request.
- **S2** The host counts each stream against its own bounds: per principal, per tenant, per tenant for anonymous callers, and in total.
- **S3** The deployment's limit on live connections counts next; a refusal gives the host's slot back, so a stream the host refuses holds nothing across the deployment. When both bounds are full, the host answers first.
- **S4** The route gets a signal that aborts when the client leaves or when the host ends the stream.
- **S5** A route that throws gives the slot back, and its error goes on unchanged.
- **S6** A route that answers with no body takes no wait.
- **S7** A request aborted while the route runs gives the slot back at once; the route's body is cancelled without waiting.
- **S8** A stream the host served itself ends with its own closing frame, so here it only holds the slot.
- **S9** Any other body is wrapped; the host ends it as the next page shows.

<!-- src: packages/transport-http/src/serve-request.ts:130-132, packages/transport-http/src/create-stream-limits.ts:55-62, packages/transport-http/src/take-stream-slot.ts:4-27, packages/transport-http/src/with-stream-slot.ts:48-71, packages/transport-http/src/with-stream-slot.ts:99-109, packages/transport-http/src/with-stream-slot.ts:156-157, packages/transport-http/test/connection-quota.test.ts:80 -->

## Settings and limits

- `live.maxStreamsPerPrincipal`: option of `httpHost`, default `20`; streams of one principal.
- `live.maxStreamsPerTenant`: option of `httpHost`, default `1000`; streams of one tenant.
- `live.maxAnonymousStreamsPerTenant`: option of `httpHost`, default `200`; anonymous streams of one tenant.
- `live.maxStreams`: option of `httpHost`, default `10000`; all streams of the process.

<!-- src: packages/transport-http/src/create-http-host.ts:65-68, packages/transport-http/src/create-http-host.ts:122-127 -->

## Where to go next

- [End a stream the host serves](end-a-stream-the-host-serves.md): the host ends the wrapped body.
- [Route the request](../../../../docs/concepts/route-the-request.md): the router hands a stream route to this flow.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
