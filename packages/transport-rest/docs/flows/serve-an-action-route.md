# Serve an action route

<!-- page: template=flow-page/1 head=a1eff492 -->

A request that matches the route of an action is decoded, run through the invoker and answered.

<!-- src: packages/transport-rest/src/create-rest-handler.ts:24-81 -->

Reached from: [REST transport flows](README.md), [@keelwerk/transport-rest](../../README.md), [Serve a request](serve-a-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A request matches an action route"])
  S1{"Route streams events?"}
  S2[["Serve a subscription"]]
  S3{"If-Match is missing, * or one row version?"}
  S4[["Decode a request"]]
  S5{"Decoding raised an error?"}
  S6{"Idempotency-Key is not reserved?"}
  S7{"Idempotency-Key is a command id?"}
  S8[["Life of an action call"]]
  S9{"Outcome is ok?"}
  S10[["Encode an answer"]]
  E1(["E1: ok"])
  E2(["E2: core.malformed_request 400"])
  E3(["E3: passed through"])
  E4(["E4: core.command_id_reserved 422"])
  E5(["E5: core.malformed_request 400"])
  E6(["E6: passed through"])
  E7(["E7: ok"])
  START --> S1
  S1 -->|"yes"| S2
  S2 --> E1
  S1 -->|"no"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 --> S9
  S9 -->|"no"| E6
  S9 -->|"yes"| S10
  S10 --> E7
  click S2 href "serve-a-subscription.md"
  click S4 href "decode-a-request.md"
  click S8 href "../../../../docs/concepts/life-of-an-action-call.md"
  click S10 href "encode-an-answer.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E6 neutral
  class E1,E7 ok
  class E2,E4,E5 err
  class S2,S4,S8,S10 link
```

Links in the diagram: [Serve a subscription](serve-a-subscription.md), [Decode a request](decode-a-request.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Encode an answer](encode-an-answer.md).

Every call to the invoker first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that the REST transport adds around them.

## Endings

| End | Result                     | When                                                                                 | The caller receives                                                                                                      | Proved by                                                                                                                                                                                                                                       |
| --- | -------------------------- | ------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`                       | The route is a subscription and the stream opens.                                    | The event stream of the host; its status is on the page of the part.                                                     | [subscription-routes.test.ts](../../test/subscription-routes.test.ts): "loan-events streams welcome, head and the loan that is created"                                                                                                         |
| E2  | `core.malformed_request`   | `If-Match` is a weak tag, holds several tags, or is not `"<digits>"`.                | 400: "If-Match must carry exactly one row version as an entity tag."                                                     | [requests-commands.test.ts](../../test/requests-commands.test.ts): "If-Match becomes ifVersion, and a failed precondition is 412"                                                                                                               |
| E3  | `passed through`           | Decoding the request raises an error.                                                | The problem document of that error, with the status of its kind.                                                         | [requests-queries.test.ts](../../test/requests-queries.test.ts): "a wrong id prefix is validation, not not_found, and never reaches the invoker"                                                                                                |
| E4  | `core.command_id_reserved` | The `Idempotency-Key` starts with the form the kernel reserves for its own commands. | 422: "A command id may not start with \"kernel:\": that form is reserved for the kernel." with the issue on `commandId`. | `packages/core/src/ids/refuse-reserved-command-id.ts:13-18`                                                                                                                                                                                     |
| E5  | `core.malformed_request`   | The `Idempotency-Key` is not a UUID of version 4 or 7, or a ULID.                    | 400: "Idempotency-Key: Expected a UUID of version 4 or 7, or a ULID."                                                    | [requests-commands.test.ts](../../test/requests-commands.test.ts): "Idempotency-Key is the command id, a replay says so"                                                                                                                        |
| E6  | `passed through`           | The invoker answers with an error.                                                   | The problem document of that error, with the status of its kind.                                                         | [quotas.test.ts](../../test/quotas.test.ts): "over the request rate: 429 core.rate_limited with Retry-After, the other tenant still served"                                                                                                     |
| E7  | `ok`                       | The invoker succeeds.                                                                | The answer of the encoder; a `HEAD` request gets its status and headers without a body.                                  | [requests-commands.test.ts](../../test/requests-commands.test.ts): "Idempotency-Key is the command id, a replay says so"; [requests-transport.test.ts](../../test/requests-transport.test.ts): "HEAD answers the headers of GET without a body" |

<!-- src: packages/transport-rest/src/create-rest-handler.ts:35-37, packages/transport-rest/src/preconditions.ts:14-32, packages/transport-rest/src/create-rest-handler.ts:40-47, packages/transport-rest/src/idempotency-key.ts:8-21, packages/core/src/ids/refuse-reserved-command-id.ts:13-18, packages/transport-rest/test/requests-commands.test.ts:200-221, packages/transport-rest/src/create-rest-handler.ts:52-80, packages/transport-rest/test/subscription-routes.test.ts:43, packages/transport-rest/test/requests-commands.test.ts:17, packages/transport-rest/test/requests-queries.test.ts:77, packages/transport-rest/test/quotas.test.ts:69, packages/transport-rest/test/problems.test.ts:71, packages/transport-rest/test/requests-commands.test.ts:189, packages/transport-rest/test/requests-transport.test.ts:132 -->

## Steps

- **S3** `If-Match: *` asks for nothing. A tag that holds one row version becomes `ifVersion`. `If-None-Match` tags are kept for a single get.
- **S6** Only a command takes a command id: the `Idempotency-Key`, or a new UUID of version 7 when the header is absent.
- **S8** The call carries the transport name `rest`, the host's session, the request id and the trace parent. A query stops when the client disconnects; a running command does not. A command that can run either way is accepted as asynchronous when the request sends `Prefer: respond-async`. A `wait` preference is read and capped at 60.
- **S10** The encoder sets the answer headers, the status and the body.

<!-- src: packages/transport-rest/src/preconditions.ts:14-32, packages/transport-rest/src/create-rest-handler.ts:46-62, packages/transport-rest/src/prefer-header.ts:9-25, packages/transport-rest/test/extras-responses.test.ts:189, packages/core/src/http/signal-of.ts:7-14 -->

## Settings and limits

- `maxBodyBytes`: setting, integer `1024` and up, default `1048576`; read for each request from the caller's scope.
- At most 60 seconds count for a `Prefer: wait` preference.

<!-- src: packages/transport-rest/src/rest-transport.ts:16, packages/transport-rest/src/create-rest-handler.ts:38-45, packages/transport-rest/src/prefer-header.ts:20 -->

## Where to go next

- [Serve a subscription](serve-a-subscription.md): a route that streams events.
- [Decode a request](decode-a-request.md): path, query string, body and `If-Match` become the input.
- [Encode an answer](encode-an-answer.md): the outcome becomes a response.
- [REST transport flows](README.md): every flow of this package.
- [@keelwerk/transport-rest](../../README.md): what the package adds and how to use it.
