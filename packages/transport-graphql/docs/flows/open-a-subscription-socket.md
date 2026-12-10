# Open a subscription socket

<!-- page: template=flow-page/1 head=a1eff492 -->

A client upgrades to a WebSocket on the GraphQL path, sends its credentials in `connection_init`, and starts subscriptions with `subscribe` messages.

<!-- src: packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:56-67, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:68-165 -->

Reached from: [GraphQL transport flows](README.md), [@keelwerk/transport-graphql](../../README.md), [Upgrade to a WebSocket](../../../../docs/concepts/upgrade-to-a-websocket.md).

## Diagram

```mermaid
flowchart TD
  START(["A client upgrades to the GraphQL path"])
  S1{"Is websocket on for the backend?"}
  S2["Read the credentials of connection_init"]
  S3{"Is the session still valid?"}
  S4{"Do the parameters and documents pass?"}
  S5{"Does the document name an operation?"}
  S6{"Is the operation a subscription?"}
  S7{"Does the host grant a slot?"}
  S8[["Stream a subscription"]]
  E1(["E1: core.not_found 404"])
  E2(["E2: core.unavailable"])
  E3(["E3: passed through"])
  E4(["E4: core.validation"])
  E5(["E5: core.unsupported"])
  E6(["E6: passed through"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 --> E7
  click S8 href "stream-a-subscription.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E6,E7 neutral
  class E1,E2,E4,E5 err
  class S8 link
```

Links in the diagram: [Stream a subscription](stream-a-subscription.md).

## Endings

| End | Result             | When                                                            | The caller receives                                                                                 | Proved by                                                                                                                                                                                                                                                                                                                 |
| --- | ------------------ | --------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.not_found`   | The backend's `websocket` setting is `false`.                   | 404 before the handshake: "There is no such endpoint."                                              | [graphql-ws-protocol.test.ts](../../test/graphql-ws-protocol.test.ts): "a backend without websocket answers 404 before the handshake"; [graphql-ws-gate.test.ts](../../test/graphql-ws-gate.test.ts): "registers graphql-transport-ws on the path of the route, and refuses a backend without websocket"                  |
| E2  | `core.unavailable` | The host's session check fails when a `subscribe` arrives.      | An `error` message on the subscription id: "The session is no longer valid."                        | `packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:103-105`                                                                                                                                                                                                                                              |
| E3  | `passed through`   | The parameters or the documents of the subscribe are refused.   | An `error` message on the subscription id with the error of the check; nothing reaches the invoker. | [graphql-ws-gate.test.ts](../../test/graphql-ws-gate.test.ts): "a subscription over the limits is an error message on its id and reaches no invoker"                                                                                                                                                                      |
| E4  | `core.validation`  | The document holds no operation, or `operationName` names none. | An `error` message on the subscription id: "Name the operation to run."                             | `packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:112-114`                                                                                                                                                                                                                                              |
| E5  | `core.unsupported` | The operation is a query or a mutation.                         | An `error` message on the subscription id: "Send queries and mutations over HTTP."                  | [graphql-ws-protocol.test.ts](../../test/graphql-ws-protocol.test.ts): "a query or mutation over the socket is refused core.unsupported"                                                                                                                                                                                  |
| E6  | `passed through`   | The host refuses a subscription slot.                           | An `error` message on the subscription id with the host's error; nothing reaches the invoker.       | [graphql-ws-gate.test.ts](../../test/graphql-ws-gate.test.ts): "a subscription refused a slot is an error message on its id and reaches no invoker"                                                                                                                                                                       |
| E7  | `continues`        | The subscription holds a slot and its checks pass.              | The stream starts; messages carry the events of the subscription.                                   | [graphql-ws-protocol.test.ts](../../test/graphql-ws-protocol.test.ts): "connectionParams open the session the socket then runs under: a pinned API version answers its deprecation notice"; [graphql-ws-gate.test.ts](../../test/graphql-ws-gate.test.ts): "every slot is released once: on complete, on error, on close" |

<!-- src: packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:69-72, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:102-105, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:106-108, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:109-114, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:115-119, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:120-121, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:122-143, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:144-146, packages/transport-graphql/test/graphql-ws-protocol.test.ts:138, packages/transport-graphql/test/graphql-ws-gate.test.ts:122, packages/transport-graphql/test/graphql-ws-gate.test.ts:143, packages/transport-graphql/test/graphql-ws-protocol.test.ts:55, packages/transport-graphql/test/graphql-ws-gate.test.ts:159, packages/transport-graphql/test/graphql-ws-protocol.test.ts:87, packages/transport-graphql/test/graphql-ws-gate.test.ts:167 -->

## Steps

- **S1** The handler answers 404 for a backend without `websocket`. The host applies its own protections: the origin check, the retired-version check at the upgrade, the cap on anonymous connections per address, the maximum duration, and the ping and pong bounds.
- **S2** The credentials are the members `token`, `tenant`, `backend` and `apiVersion` of the connection parameters. Each must be a string, or the socket closes with 4400 "Invalid connection parameters". They are read once and never kept; other members are ignored.
- **S3** The host opens the session from the credentials, and a `subscribe` runs only when its session check holds.
- **S4** The parameters of the `subscribe` payload and its document go through the same checks as an HTTP request, with the document alone as the batch.
- **S5** Each subscription holds one slot of the host; the slot is released when the subscription completes, fails or the socket closes.
- **S6** The library's own wait for `connection_init` is off; the host's wait applies.

<!-- src: packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:56-72, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:14-30, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:88-98, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:99-108, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:73-78, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:152-164, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:86-88, packages/transport-graphql/test/graphql-ws-protocol.test.ts:107, packages/transport-graphql/test/graphql-ws-protocol.test.ts:65, packages/transport-graphql/test/graphql-ws-gate.test.ts:167 -->

## Settings and limits

- `websocket`: setting, boolean, default `false`; turns the socket on for a backend.

<!-- src: packages/transport-graphql/src/graphql-transport.ts:17, packages/transport-graphql/src/graphql-config.ts:7 -->

## Where to go next

- [Stream a subscription](stream-a-subscription.md): the stream a granted subscription runs.
- [Read the parameters of a request](read-the-parameters-of-a-request.md): the check of the payload.
- [Check the documents of a request](check-the-documents-of-a-request.md): the limits and validation of the document.
- [GraphQL transport flows](README.md): every flow of this package.
- [@keelwerk/transport-graphql](../../README.md): what the package adds and how to use it.
