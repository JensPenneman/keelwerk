# Receive a socket message

<!-- page: template=flow-page/1 head=a1eff492 -->

A text message reaches a tRPC socket and is handed to tRPC, taken as the first message or queued; one over a bound closes the socket.

<!-- src: packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:5-117 -->

Reached from: [tRPC transport flows](README.md), [@keelwerk/transport-trpc](../../README.md), [Open a tRPC WebSocket](open-a-trpc-websocket.md).

## Diagram

```mermaid
flowchart TD
  START(["A text message reaches the socket"])
  S1{"Socket is handed to tRPC?"}
  S2{"Message within maxBodyBytes?"}
  S3{"Handler waits for the first message?"}
  S4{"Queue within four bounds?"}
  S5["Queue the message"]
  E1(["E1: core.payload_too_large close 4400"])
  E2(["E2: core.quota_exceeded close 4429"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S3 -->|"yes"| S2
  S3 -->|"no"| S4
  S2 -->|"no"| E1
  S2 -->|"yes"| E3
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 err
  class E3 neutral
```

## Endings

| End | Result                   | When                                                                                         | The caller receives                                                                       | Proved by                                                                                                                                                                      |
| --- | ------------------------ | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.payload_too_large` | A message holds strictly more than `maxBodyBytes` bytes when it is handed over.              | The message is dropped and runs nothing; the socket closes 4400 `core.payload_too_large`. | [socket-limits.test.ts](../../test/socket-limits.test.ts): "a message longer than the body limit is dropped and closes the socket 4400 core.payload_too_large without running" |
| E2  | `core.quota_exceeded`    | The queued bytes pass four times the smaller of `maxBodyBytes` and the host's message bound. | The socket closes 4429 `core.quota_exceeded`.                                             | [socket-limits.test.ts](../../test/socket-limits.test.ts): "what waits for the host to open is bounded in bytes: past four limits the socket closes 4429 core.quota_exceeded"  |
| E3  | `continues`              | The message is handed to tRPC or taken as the first message, or it waits in the queue.       | Nothing yet; tRPC runs the calls of the message.                                          | [socket-limits.test.ts](../../test/socket-limits.test.ts): "the first message is measured when it is taken, and one within the limit is handed over"                           |

<!-- src: packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:34-45, packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:49-68, packages/transport-trpc/test/socket-limits.test.ts:15, packages/transport-trpc/test/socket-limits.test.ts:181, packages/transport-trpc/test/socket-limits.test.ts:125 -->

## Steps

- **S1** A message that is not text is ignored, and so is every message after the socket has ended. Once tRPC listens, the message goes to its listeners.
- **S2** The size is counted in bytes, as over HTTP: a message of exactly `maxBodyBytes` bytes passes.
- **S3** The first message of a socket that asked for `connectionParams` is taken by the handler as it arrives, or from the queue.
- **S4** Before the host opens the session, the socket holds messages in a queue bounded in bytes.
- **S5** Queued messages reach tRPC in order, and each is measured against the limit of the opened session when it is handed over; one over it closes the socket 4400.

<!-- src: packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:5-20, packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:49-68, packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:97-116, packages/transport-trpc/test/socket-limits.test.ts:112, packages/transport-trpc/test/socket-limits.test.ts:137 -->

## Settings and limits

- `maxBodyBytes`: setting, integer `1024` and up, default `1048576`; the most bytes of one message.
- The queue before the session opens holds at most `4` times the smaller of `maxBodyBytes` and the host's message bound.

<!-- src: packages/transport-trpc/src/trpc-transport.ts:16, packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:6, packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:63 -->

## Where to go next

- [Open a tRPC WebSocket](open-a-trpc-websocket.md): the flow that reads the first message.
- [tRPC transport flows](README.md): every flow of this package.
- [@keelwerk/transport-trpc](../../README.md): what the package adds and how to use it.
