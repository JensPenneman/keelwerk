# Answer an oRPC request

<!-- page: template=flow-page/1 head=a1eff492 -->

The host hands a request to the oRPC mount, which answers a procedure call, an OpenAPI document or a refusal.

<!-- src: packages/transport-orpc/src/mount/create-orpc-handler.ts:71-128 -->

Reached from: [oRPC transport flows](README.md), [@keelwerk/transport-orpc](../../README.md), [Route the request](../../../../docs/concepts/route-the-request.md).

## Diagram

```mermaid
flowchart TD
  START(["The host routes a request to oRPC"])
  S1{"Mount is open?"}
  S2{"GET of the OpenAPI document?"}
  S3{"Version has this handler?"}
  S4{"Body within maxBodyBytes?"}
  S5{"Path matches a procedure?"}
  S6{"Procedure is a subscription?"}
  S7[["Open a subscription"]]
  S8[["Call a query or command"]]
  S9{"Procedure answered?"}
  S10{"Command accepted as async?"}
  S11[["Map an error to the wire"]]
  E1(["E1: core.unavailable 503"])
  E2(["E2: ok 200"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.payload_too_large 413"])
  E5(["E5: core.not_found 404"])
  E6(["E6: ok, accepted 202"])
  E7(["E7: ok 200"])
  E8(["E8: passed through"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"yes"| S7
  S6 -->|"no"| S8
  S7 --> S9
  S8 --> S9
  S9 -->|"yes"| S10
  S9 -->|"no"| S11
  S10 -->|"yes"| E6
  S10 -->|"no"| E7
  S11 --> E8
  click S7 href "open-a-subscription.md"
  click S8 href "call-a-query-or-command.md"
  click S11 href "map-an-error-to-the-wire.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E6,E7 ok
  class E1,E3,E4,E5 err
  class E8 neutral
  class S7,S8,S11 link
```

Links in the diagram: [Open a subscription](open-a-subscription.md), [Call a query or command](call-a-query-or-command.md), [Map an error to the wire](map-an-error-to-the-wire.md).

## Endings

| End | Result                   | When                                                   | The caller receives                                                                                                                      | Proved by                                                                                                                                                                                                                                                                           |
| --- | ------------------------ | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unavailable`       | The mount started closing before the request arrived.  | 503 with `Retry-After: 1`: "The API is shutting down."                                                                                   | [router.test.ts](../../test/router.test.ts): "close answers unavailable and waits for the request in flight"                                                                                                                                                                        |
| E2  | `ok`                     | The OpenAPI route gets `GET` at `/openapi.json`.       | 200 with the OpenAPI document of the session's API version as JSON.                                                                      | [openapi-handler.test.ts](../../test/openapi-handler.test.ts): "GET <prefix>/openapi.json answers the document of the session's version"                                                                                                                                            |
| E3  | `core.not_found`         | The session's API version has no handler of this kind. | 404.                                                                                                                                     | `packages/transport-orpc/src/mount/create-orpc-handler.ts:93-95`                                                                                                                                                                                                                    |
| E4  | `core.payload_too_large` | The body is over `maxBodyBytes`.                       | 413.                                                                                                                                     | [body-bound.test.ts](../../test/body-bound.test.ts): "a body with a content-length above the limit is refused 413 before it is read"; [body-bound.test.ts](../../test/body-bound.test.ts): "a body of one byte over the limit without a content-length is refused 413"              |
| E5  | `core.not_found`         | oRPC has no procedure at the path.                     | 404: "There is no oRPC procedure at this path."                                                                                          | [errors.test.ts](../../test/errors.test.ts): "an unknown path is core.not_found 404"                                                                                                                                                                                                |
| E6  | `ok, accepted`           | The command was accepted as asynchronous.              | 202 with the receipt; `Preference-Applied: respond-async` when the caller asked for it.                                                  | [response-facts.test.ts](../../test/response-facts.test.ts): "prefer respond-async answers 202, names the preference and echoes the command id"; [response-facts.test.ts](../../test/response-facts.test.ts): "an async command without Prefer answers 202 and names no preference" |
| E7  | `ok`                     | The procedure answered without a failure.              | 200 with the output and the headers of the call.                                                                                         | [response-facts.test.ts](../../test/response-facts.test.ts): "a command that succeeded sets both"; [client.test.ts](../../test/client.test.ts): "a query answers Temporal values natively"                                                                                          |
| E8  | `passed through`         | The procedure or oRPC raised an error.                 | The error's own status; 401 adds `WWW-Authenticate`; 429 and 503 add `Retry-After` when a wait is known (not for `core.quota_exceeded`). | [errors.test.ts](../../test/errors.test.ts): "401 carries WWW-Authenticate, 429 Retry-After"                                                                                                                                                                                        |

<!-- src: packages/transport-orpc/src/mount/mount-orpc.ts:36-50, packages/transport-orpc/src/mount/create-orpc-handler.ts:81-95, packages/transport-orpc/src/mount/create-orpc-handler.ts:113-125, packages/transport-orpc/src/mount/create-orpc-handler.ts:39-56, packages/transport-orpc/src/mount/failure-headers.ts:5-11, packages/transport-orpc/test/router.test.ts:129, packages/transport-orpc/test/openapi-handler.test.ts:95, packages/transport-orpc/test/body-bound.test.ts:119, packages/transport-orpc/test/body-bound.test.ts:157, packages/transport-orpc/test/errors.test.ts:124, packages/transport-orpc/test/errors.test.ts:92, packages/transport-orpc/test/response-facts.test.ts:43, packages/transport-orpc/test/response-facts.test.ts:55, packages/transport-orpc/test/response-facts.test.ts:149, packages/transport-orpc/test/client.test.ts:32 -->

## Steps

- **S1** Every request counts as in flight until it settles; a mount that is closing refuses new ones.
- **S2** Only the OpenAPI route answers the document, and only when the `openapi` option is set.
- **S3** The mount of the session's API version holds a handler for this route kind, or none.
- **S4** `GET` and `HEAD` pass; any other body is read within `maxBodyBytes` of the backend, and a declared length above it is refused before a byte is read. A `HEAD` that the route counts as a stream, to a subscription path or with an event-stream `Accept`, does not get here: the host answers it 405 first.
- **S5** oRPC matches the path below the mount prefix against the procedures of the surface.
- **S6** A subscription procedure opens a stream; every other procedure is a query or command.
- **S7** The subscription runs as its own flow.
- **S8** The query or command runs as its own flow.
- **S9** A call that recorded a failure takes the error path; an oRPC answer of 400 or more with no recorded failure leaves without the success headers.
- **S10** A success adds the cookies, `keelwerk-command-id`, `idempotent-replayed`, `keelwerk-effects`, `preference-applied` and the deprecation headers the call asked for.
- **S11** The error is mapped, and its answer carries the failure headers only.

<!-- src: packages/transport-orpc/src/mount/mount-orpc.ts:36-56, packages/transport-orpc/src/mount/create-orpc-handler.ts:81-125, packages/transport-orpc/src/mount/create-orpc-handler.ts:21-25, packages/transport-orpc/src/mount/create-orpc-handler.ts:39-56, packages/transport-orpc/src/mount/orpc-streams.ts:13-22, packages/transport-http/src/serve-request.ts:130-132, packages/transport-orpc/test/subscriptions.test.ts:268 -->

## Settings and limits

- `maxBodyBytes`: setting, integer `1024` and up, default `1048576`; the most bytes of a request body.
- The shutdown refusal names a wait of `1` second.

<!-- src: packages/transport-orpc/src/orpc-transport.ts:16, packages/transport-orpc/src/mount/mount-orpc.ts:40 -->

## Where to go next

- [Mount the oRPC transport](mount-the-orpc-transport.md): the mount that registers these routes at start.
- [Call a query or command](call-a-query-or-command.md): a procedure that is no subscription.
- [Open a subscription](open-a-subscription.md): a procedure that streams.
- [Map an error to the wire](map-an-error-to-the-wire.md): a procedure or oRPC raised an error.
- [oRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-orpc](../../README.md): what the package adds and how to use it.
