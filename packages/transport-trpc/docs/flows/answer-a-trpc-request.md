# Answer a tRPC request

<!-- page: template=flow-page/1 head=a1eff492 -->

The host hands a request to the tRPC mount, which gates it, runs the procedure at its path and answers the result or the refusal.

<!-- src: packages/transport-trpc/src/mount/create-trpc-handler.ts:69-181 -->

Reached from: [tRPC transport flows](README.md), [@keelwerk/transport-trpc](../../README.md), [Route the request](../../../../docs/concepts/route-the-request.md).

## Diagram

```mermaid
flowchart TD
  START(["The host routes a request to tRPC"])
  S1[["Gate a tRPC request"]]
  S2{"Gate passes?"}
  S3["Run the router with tRPC"]
  S4{"Path names a subscription?"}
  S5[["Stream a subscription"]]
  S6[["Call a query or command"]]
  S7{"Procedure answered?"}
  S8{"Command accepted as async?"}
  S9{"JSON-lines batch sets headers?"}
  S10["Read the answer and add the headers"]
  E1(["E1: passed through"])
  E2(["E2: passed through"])
  E3(["E3: ok, accepted 200"])
  E4(["E4: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S7
  S6 --> S7
  S7 -->|"no"| E2
  S7 -->|"yes"| S8
  S8 -->|"yes"| E3
  S8 -->|"no"| S9
  S9 -->|"yes"| S10
  S9 -->|"no"| E4
  S10 --> E4
  click S1 href "gate-a-trpc-request.md"
  click S5 href "stream-a-subscription.md"
  click S6 href "call-a-query-or-command.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3,E4 ok
  class E1,E2 neutral
  class S1,S5,S6 link
```

Links in the diagram: [Gate a tRPC request](gate-a-trpc-request.md), [Stream a subscription](stream-a-subscription.md), [Call a query or command](call-a-query-or-command.md).

## Endings

| End | Result           | When                                                                   | The caller receives                                                                                                                     | Proved by                                                                                                                                                                                                                                                      |
| --- | ---------------- | ---------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed through` | A check of the gate refused the request.                               | The refusal of the gate, in tRPC's single-call error form with `data.keelwerk`; 401 adds `WWW-Authenticate`, a wait adds `Retry-After`. | [shutdown.test.ts](../../test/shutdown.test.ts): "close ends open streams and answers new requests unavailable"                                                                                                                                                |
| E2  | `passed through` | A procedure raised an error, or the handler raised one while tRPC ran. | The error with the status of its tRPC code and `data.keelwerk`, the wire error with the request id.                                     | [errors.test.ts](../../test/errors.test.ts): "data.keelwerk is the wire error with the request id"                                                                                                                                                             |
| E3  | `ok, accepted`   | A command was accepted as asynchronous.                                | 200 with `commandId` and `status`; `Preference-Applied` when the caller asked for it.                                                   | [streams.test.ts](../../test/streams.test.ts): "Prefer: respond-async answers the receipt with preference-applied and the effects"                                                                                                                             |
| E4  | `ok`             | The procedure answered, or the subscription opened.                    | 200 with the encoded output, or the event stream; a command adds `Keelwerk-Command-Id` and `Keelwerk-Effects`.                          | [router.test.ts](../../test/router.test.ts): "a query runs with GET, a command with POST, and the other method is refused"; [trpc-client.test.ts](../../test/trpc-client.test.ts): "@trpc/client calls a query, a command and a subscription through the host" |

<!-- src: packages/transport-trpc/src/mount/create-trpc-handler.ts:104-113, packages/transport-trpc/src/mount/create-trpc-handler.ts:149-179, packages/transport-trpc/src/mount/trpc-refusal.ts:15-38, packages/transport-trpc/src/mount/trpc-response-meta.ts:9-19, packages/transport-trpc/src/router/invoke-procedure.ts:104-109, packages/transport-trpc/test/shutdown.test.ts:7, packages/transport-trpc/test/errors.test.ts:76, packages/transport-trpc/test/streams.test.ts:197, packages/transport-trpc/test/router.test.ts:61, packages/transport-trpc/test/trpc-client.test.ts:11 -->

## Steps

- **S1** The gate runs as its own flow; every ending it gives besides `continues` is answered as it stands.
- **S2** A request that passes goes on to tRPC; one that does not is answered in tRPC's error form, with the headers of its status.
- **S3** `fetchRequestHandler` runs the router of the session's API version with at most 20 calls, no method override, and the context of the request.
- **S4** The procedure type of the path decides: `subscription` streams, `query` and `mutation` call.
- **S5** The subscription runs as its own flow.
- **S6** The query or command runs as its own flow.
- **S7** An internal error is logged once with the request id and its code; the answer carries the title of its kind only.
- **S8** A receipt is answered as `{ commandId, status }` and marks the answer as accepted.
- **S9** tRPC fixes the headers of a JSON-lines answer before a procedure runs, so a batch that calls a command or an action with a cookie hint is read to its end.
- **S10** The answer is sent again with `Set-Cookie` for every call, and for one call `Keelwerk-Command-Id`, `Keelwerk-Effects` and `Preference-Applied`.

<!-- src: packages/transport-trpc/src/mount/create-trpc-handler.ts:56-67, packages/transport-trpc/src/mount/create-trpc-handler.ts:147-179, packages/transport-trpc/src/mount/trpc-response-meta.ts:9-19, packages/transport-trpc/src/mount/trpc-error-logger.ts:9-22, packages/transport-trpc/src/router/invoke-procedure.ts:104-109, packages/transport-trpc/src/router/build-trpc-router.ts:85-98 -->

## Settings and limits

- At most `20` calls in one batch.
- `maxBodyBytes`: setting, integer `1024` and up, default `1048576`; the most bytes of a request body.

<!-- src: packages/transport-trpc/src/mount/create-trpc-handler.ts:160, packages/transport-trpc/src/trpc-transport.ts:16 -->

## Where to go next

- [Gate a tRPC request](gate-a-trpc-request.md): the checks before tRPC runs.
- [Call a query or command](call-a-query-or-command.md): a procedure that is no subscription.
- [Stream a subscription](stream-a-subscription.md): a procedure that streams.
- [tRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-trpc](../../README.md): what the package adds and how to use it.
