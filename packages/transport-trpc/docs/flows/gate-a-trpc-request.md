# Gate a tRPC request

<!-- page: template=flow-page/1 head=a1eff492 -->

Before tRPC runs, the mount checks the version, the shutdown state, the URL, the body, the subscription rules and the command headers of a request.

<!-- src: packages/transport-trpc/src/mount/create-trpc-handler.ts:69-113, packages/transport-trpc/src/mount/create-trpc-handler.ts:114-148 -->

Reached from: [tRPC transport flows](README.md), [@keelwerk/transport-trpc](../../README.md), [Answer a tRPC request](answer-a-trpc-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A request reaches the tRPC route"])
  S1{"Version has a mount?"}
  S2{"Mount is open?"}
  S3{"URL has no connectionParams?"}
  S4{"Path names a procedure?"}
  S5{"Body within maxBodyBytes?"}
  S6{"Subscription sent alone with event-stream?"}
  S7{"Command headers fit one call?"}
  E1(["E1: passed through"])
  E2(["E2: core.unavailable 503"])
  E3(["E3: core.validation 400"])
  E4(["E4: core.not_found 404"])
  E5(["E5: core.payload_too_large 413"])
  E6(["E6: core.unsupported 406"])
  E7(["E7: core.malformed_request 400"])
  E8(["E8: continues"])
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
  S6 -->|"no"| E6
  S6 -->|"yes"| S7
  S7 -->|"no"| E7
  S7 -->|"yes"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3,E4,E5,E6,E7 err
  class E1,E8 neutral
```

## Endings

| End | Result                   | When                                                                                        | The caller receives                                                                                     | Proved by                                                                                                                                                                                                              |
| --- | ------------------------ | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through`         | The session's API version has no mount, and the lookup raises an error.                     | The error with its own status, in tRPC's error form, answered through the router of the newest version. | none                                                                                                                                                                                                                   |
| E2  | `core.unavailable`       | The mount started closing before the request arrived.                                       | 503 with `Retry-After: 1`: "The API is shutting down."                                                  | [shutdown.test.ts](../../test/shutdown.test.ts): "close ends open streams and answers new requests unavailable"                                                                                                        |
| E3  | `core.validation`        | The URL holds a `connectionParams` query parameter.                                         | 400 with an issue at `query.connectionParams`: "Not read over HTTP."                                    | [subscriptions-sse.test.ts](../../test/subscriptions-sse.test.ts): "connectionParams in the URL are refused: they are read on the socket only"                                                                         |
| E4  | `core.not_found`         | The path still starts or ends with a slash after one slash is trimmed from each end.        | 404: "There is no procedure at this path."                                                              | none                                                                                                                                                                                                                   |
| E5  | `core.payload_too_large` | A body of more than `maxBodyBytes` bytes arrives.                                           | 413.                                                                                                    | [router.test.ts](../../test/router.test.ts): "a body over the configured bound is refused as too large"                                                                                                                |
| E6  | `core.unsupported`       | A subscription is in a batch, or the request lacks `Accept: text/event-stream`.             | 406: "A subscription is sent alone, with Accept: text/event-stream, and is not part of a batch."        | [streams.test.ts](../../test/streams.test.ts): "a subscription without Accept: text/event-stream is refused 406 before it runs"; [streams.test.ts](../../test/streams.test.ts): "a subscription in a batch is refused" |
| E7  | `core.malformed_request` | An `Idempotency-Key` or `Prefer: respond-async` comes with a request of more than one call. | 400: "An Idempotency-Key names one command: send it with a request of one call."                        | [streams.test.ts](../../test/streams.test.ts): "Idempotency-Key with two calls is refused"; [streams.test.ts](../../test/streams.test.ts): "Prefer: respond-async with two calls is refused"                           |
| E8  | `continues`              | Every check passes.                                                                         | Nothing yet; the request goes on to [Answer a tRPC request](answer-a-trpc-request.md).                  | [router.test.ts](../../test/router.test.ts): "a query runs with GET, a command with POST, and the other method is refused"                                                                                             |

<!-- src: packages/transport-trpc/src/mount/create-trpc-handler.ts:104-108, packages/transport-trpc/src/mount/create-trpc-handler.ts:111-113, packages/transport-trpc/src/mount/create-trpc-handler.ts:116-123, packages/transport-trpc/src/mount/create-trpc-handler.ts:127-131, packages/transport-trpc/src/mount/create-trpc-handler.ts:132-135, packages/transport-trpc/src/mount/create-trpc-handler.ts:138-146, packages/transport-trpc/src/mount/trpc-command-options-of.ts:16-28, packages/transport-trpc/test/shutdown.test.ts:7, packages/transport-trpc/test/subscriptions-sse.test.ts:134, packages/transport-trpc/test/router.test.ts:83, packages/transport-trpc/test/streams.test.ts:92, packages/transport-trpc/test/streams.test.ts:130, packages/transport-trpc/test/streams.test.ts:145, packages/transport-trpc/test/streams.test.ts:155, packages/transport-trpc/test/router.test.ts:61 -->

## Steps

- **S1** The handler asks the version projection for the mount of the session's API version. A lookup that raises is refused with the error the lookup raised.
- **S2** After `close` begins, every new request is refused with a wait of 1 second.
- **S3** Over HTTP the credentials are not read from the URL; pin the API version with the `Keelwerk-Version` header or the `keelwerk-version` query parameter.
- **S4** The path is read from the URL tRPC sees; `batch=1` splits it on commas. A malformed escape is left for tRPC to refuse.
- **S5** `GET` and `HEAD` carry no body. Any other body is read within `maxBodyBytes` of the session's scope, and a body over it ends the request. A `HEAD` that asks for an event stream or for JSON lines is a stream request of this route, so the host answers it 405 first and the gate does not see it.
- **S6** A subscription runs only as the one call of a request that asks for `text/event-stream`.
- **S7** The `Idempotency-Key` header becomes the command id and `Prefer: respond-async` the asynchronous preference; each names one command.

<!-- src: packages/transport-trpc/src/mount/create-trpc-handler.ts:34-45, packages/transport-trpc/src/mount/create-trpc-handler.ts:104-148, packages/transport-trpc/src/mount/trpc-command-options-of.ts:14-32, packages/transport-trpc/src/mount/trpc-streams.ts:17-20, packages/transport-http/src/serve-request.ts:130-132, packages/transport-trpc/test/stream-media-type.test.ts:49 -->

## Settings and limits

- `maxBodyBytes`: setting, integer `1024` and up, default `1048576`; the most bytes of a request body.
- At most `20` calls in one batch; tRPC refuses more.
- The shutdown refusal names a wait of `1` second.

<!-- src: packages/transport-trpc/src/trpc-transport.ts:16, packages/transport-trpc/src/mount/create-trpc-handler.ts:160, packages/transport-trpc/src/mount/create-trpc-handler.ts:112, packages/transport-trpc/test/router.test.ts:73 -->

## Where to go next

- [Answer a tRPC request](answer-a-trpc-request.md): the request passes the gate.
- [tRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-trpc](../../README.md): what the package adds and how to use it.
