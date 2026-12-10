# Open a subscription stream

<!-- page: template=flow-page/1 head=a1eff492 -->

A client asks the subscribe endpoint for a subscription; the host checks the request and the bounds, then answers a server-sent event stream.

<!-- src: packages/transport-http/src/subscribe-endpoint.ts:10-95 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Handle a request at the host](handle-a-request-at-the-host.md).

## Diagram

```mermaid
flowchart TD
  START(["A client calls subscribe"])
  S1{"The app has an sse carrier?"}
  S2{"The request parses?"}
  S3{"The surface holds the action?"}
  S4{"The action is a subscription?"}
  S5{"The input decodes?"}
  S6{"The stream bounds have room?"}
  S7["Subscribe through the invoker"]
  S8[["Serve a subscription stream"]]
  E1(["E1: core.not_found 404"])
  E2(["E2: core.malformed_request 400"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.unsupported 422"])
  E5(["E5: core.validation 422"])
  E6(["E6: core.quota_exceeded 429"])
  E7(["E7: core.concurrency_limited 429"])
  E8(["E8: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"host bound full"| E6
  S6 -->|"deployment bound full"| E7
  S6 -->|"room"| S7
  S7 --> S8
  S8 --> E8
  click S8 href "serve-a-subscription-stream.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E8 ok
  class E1,E2,E3,E4,E5,E6,E7 err
  class S8 link
```

Links in the diagram: [Serve a subscription stream](serve-a-subscription-stream.md).

## Endings

| End | Result                     | When                                                                                                                                                  | The caller receives                                                                                                                       | Proved by                                                                                                                                                                                            |
| --- | -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.not_found`           | The app fills no live carrier named `sse`.                                                                                                            | 404: "There is no such endpoint."                                                                                                         | [subscribe.test.ts](../../test/subscribe.test.ts): "the endpoint is not found"                                                                                                                       |
| E2  | `core.malformed_request`   | A token is too long or has other characters, a member has two values, a `GET` input is not JSON or is above 8 KiB, or a `POST` body is not an object. | 400 with an issue on the member; the value is never echoed or logged.                                                                     | [subscribe.test.ts](../../test/subscribe.test.ts): "a token too long, with other characters, two values or not in the form of a state token is 400 and never logged"                                 |
| E3  | `core.not_found`           | The surface of the request's API version holds no action of that name.                                                                                | 404: "There is no such subscription."                                                                                                     | [subscribe.test.ts](../../test/subscribe.test.ts): "an unknown action is not found, a command unsupported"                                                                                           |
| E4  | `core.unsupported`         | The action is a command or a query.                                                                                                                   | 422: "This action is not a subscription."                                                                                                 | [subscribe.test.ts](../../test/subscribe.test.ts): "an unknown action is not found, a command unsupported"                                                                                           |
| E5  | `core.validation`          | The input, or the filter in it, does not fit the action's input.                                                                                      | 422: "The input does not match the schema of the action." with every issue.                                                               | `packages/transport-http/src/subscribe-endpoint.ts:53`, `packages/core/src/http/input-mismatch-error.ts:12-16`                                                                                       |
| E6  | `core.quota_exceeded`      | A bound of the host is full: streams of the principal, of the tenant, anonymous streams of the tenant, or all streams.                                | 429: "Too many streams are open."                                                                                                         | [subscribe.test.ts](../../test/subscribe.test.ts): "the 21st stream of a principal is 429 core.quota_exceeded"                                                                                       |
| E7  | `core.concurrency_limited` | The deployment-wide limit on a tenant's live connections refuses; the host's own slot goes back.                                                      | 429 with `Retry-After: 1`.                                                                                                                | [connection-quota.test.ts](../../test/connection-quota.test.ts): "past core.liveConnections a stream is refused with core.concurrency_limited, and the stream the host counted for it is given back" |
| E8  | `ok`                       | Every check passes.                                                                                                                                   | 200 with `content-type: text/event-stream; charset=utf-8`, `cache-control: no-store`; the first events are `welcome` and the first items. | [subscribe.test.ts](../../test/subscribe.test.ts): "GET and POST stream welcome, head and wire-encoded items"                                                                                        |

<!-- src: packages/transport-http/src/subscribe-endpoint.ts:27-34, packages/transport-http/src/parse-subscribe-request.ts:20-72, packages/transport-http/src/subscribe-endpoint.ts:37-52, packages/core/src/http/input-mismatch-error.ts:10-17, packages/transport-http/src/take-stream-slot.ts:15-25, packages/transport-http/src/sse-connection.ts:156-163, packages/transport-http/test/subscribe.test.ts:169, packages/transport-http/test/subscribe.test.ts:91, packages/transport-http/test/subscribe.test.ts:133, packages/transport-http/test/subscribe.test.ts:247, packages/transport-http/test/connection-quota.test.ts:46, packages/transport-http/test/subscribe.test.ts:35 -->

## Steps

- **S1** The live carrier of the app named `sse` writes the events. Without it nothing else runs.
- **S2** A `GET` reads `action`, `input` and `after` from the query; a `POST` reads them from a JSON body. `Last-Event-ID` wins over `after`. A token holds at most 128 characters of `0-9`, `a-z` and `.`.
- **S3** The action is looked up in the surface of the request's API version. A surface that cannot be built answers 500 and logs one line.
- **S4** Only an action of the kind subscription opens a stream.
- **S5** The input is decoded like the input of any action.
- **S6** The host counts the stream against its bounds, then the deployment counts it against `core.liveConnections`.
- **S7** The invoker subscribes and translates each item once for this API version. A failure here gives the slot back and is thrown to the host.
- **S8** The carrier serves the frames on a connection the host owns. The ticket, if any, is dropped from the carrier the stream keeps.

<!-- src: packages/transport-http/src/subscribe-endpoint.ts:27, packages/transport-http/src/parse-subscribe-request.ts:26-32, packages/transport-http/src/served-surface-of.ts:1-18, packages/transport-http/src/subscribe-endpoint.ts:46-52, packages/transport-http/src/subscribe-endpoint.ts:53-63, packages/transport-http/src/subscribe-endpoint.ts:64-94, packages/transport-http/test/subscribe.test.ts:188 -->

## Settings and limits

- `live.maxStreamsPerPrincipal`, `live.maxStreamsPerTenant`, `live.maxAnonymousStreamsPerTenant` and `live.maxStreams`: options of `httpHost`, defaults `20`, `1000`, `200` and `10000`.
- At most `8192` bytes of `input` in the query of a `GET`; a `POST` body meets `maxBodyBytes`.

<!-- src: packages/transport-http/src/create-http-host.ts:65-68, packages/transport-http/src/parse-subscribe-request.ts:7, packages/transport-http/src/parse-subscribe-request.ts:55-57 -->

## Where to go next

- [Serve a subscription stream](serve-a-subscription-stream.md): the stream after the 200.
- [Check the origin of a request](check-the-origin-of-a-request.md): a cookie stream needs an allowed origin.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
