# Admit a socket call

<!-- page: template=flow-page/1 head=a1eff492 -->

A query or subscription on a tRPC socket meets four checks in order before it runs; a call that fails one runs nothing.

<!-- src: packages/transport-trpc/src/socket/admit-socket-call.ts:4-31 -->

Reached from: [tRPC transport flows](README.md), [@keelwerk/transport-trpc](../../README.md), [Call a query or command](call-a-query-or-command.md), [Stream a subscription](stream-a-subscription.md).

## Diagram

```mermaid
flowchart TD
  START(["A call runs on a tRPC socket"])
  S1{"Action is a command?"}
  S2{"Action has a cookie hint?"}
  S3{"Mount is closing?"}
  S4{"Session check holds?"}
  E1(["E1: core.unsupported 422"])
  E2(["E2: core.unsupported 422"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: core.unavailable 503"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4 err
  class E5 neutral
```

## Endings

| End | Result             | When                                                        | The caller receives                                                                        | Proved by                                                                                                                                                                                    |
| --- | ------------------ | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.unsupported` | The action is a command.                                    | An error on the call's id with code `UNPROCESSABLE_CONTENT`: "Send commands over HTTP."    | [socket-handler.test.ts](../../test/socket-handler.test.ts): "a command over the socket is refused core.unsupported and reaches no invoker"                                                  |
| E2  | `core.unsupported` | The action sets or clears a cookie through its cookie hint. | An error on the call's id: "This action sets a cookie and is not available over a socket." | [socket-handler.test.ts](../../test/socket-handler.test.ts): "an action with a cookie hint is refused core.unsupported, a query and a command alike"                                         |
| E3  | `core.unavailable` | The call starts after the mount began to close.             | An error with a wait of 1 second: "The API is shutting down."                              | [socket-closing.test.ts](../../test/socket-closing.test.ts): "after the mount began to close a query and a subscription are refused core.unavailable and reach no invoker"                   |
| E4  | `core.unavailable` | The host's session check of the socket fails.               | An error: "The session is no longer valid."                                                | [socket-handler.test.ts](../../test/socket-handler.test.ts): "every query and subscription runs the session check first, and a session that does not hold is refused core.unavailable unrun" |
| E5  | `continues`        | All four checks pass.                                       | Nothing yet; the call runs.                                                                | [socket-handler.test.ts](../../test/socket-handler.test.ts): "a query runs and answers as the tRPC protocol does"                                                                            |

<!-- src: packages/transport-trpc/src/socket/admit-socket-call.ts:17-30, packages/transport-trpc/test/socket-handler.test.ts:100, packages/transport-trpc/test/socket-handler.test.ts:120, packages/transport-trpc/test/socket-closing.test.ts:11, packages/transport-trpc/test/socket-handler.test.ts:151, packages/transport-trpc/test/socket-handler.test.ts:93 -->

## Steps

- **S1** A command needs the command id, the `Prefer` and the effects headers of an HTTP request, so it runs over HTTP only.
- **S2** A cookie hint sets a cookie, which an answer on a socket cannot; the action is refused, whether it is a query or a command.
- **S3** The check is the same one HTTP applies to a request that arrives after the close.
- **S4** The host answers whether the socket's session still holds; every query and subscription meets it before it runs.

<!-- src: packages/transport-trpc/src/socket/admit-socket-call.ts:4-31 -->

## Settings and limits

- The refusal of a closing mount names a wait of `1` second.

<!-- src: packages/transport-trpc/src/socket/admit-socket-call.ts:26 -->

## Where to go next

- [Call a query or command](call-a-query-or-command.md): the call that runs after the admission.
- [Stream a subscription](stream-a-subscription.md): the subscription that runs after the admission.
- [tRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-trpc](../../README.md): what the package adds and how to use it.
