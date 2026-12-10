# Stop the host

<!-- page: template=flow-page/1 head=a1eff492 -->

The runtime stops the host with a deadline: streams and sockets are told to go, requests in flight finish, and what is left is cut.

<!-- src: packages/transport-http/src/create-http-host.ts:217-241, packages/transport-http/src/create-lifecycle.ts:32-44 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime stops the host"])
  S1["Tell every stream and live socket to go away"]
  S2["Close the listeners and start the cut timer"]
  S3{"Requests in flight end by the deadline?"}
  S4["Wait for the goodbyes and close the sockets"]
  S5["Close all connections and terminate the sockets"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> E1
  S5 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When                                              | The caller receives                                                                                                     | Proved by                                                                                                                                                                                                                                                       |
| --- | ------ | ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | Every request in flight ends before the deadline. | No HTTP answer; `stop()` resolves, the listeners are closed and every socket has closed with 1001.                      | [lifecycle.test.ts](../../test/lifecycle.test.ts): "drains an in-flight request, then refuses new ones with 503"; [live-socket-life.test.ts](../../test/live-socket-life.test.ts): "stop closes every socket with 1001 and ends every subscription"             |
| E2  | `ok`   | A request is still in flight at the deadline.     | No HTTP answer; `stop()` resolves after the host closes the connections and terminates the sockets that did not answer. | [lifecycle.test.ts](../../test/lifecycle.test.ts): "gives up at the deadline"; [runtime-host.test.ts](../../test/runtime-host.test.ts): "a mount that closes only at the deadline does not delay the host stop, and a request in flight does not hold the stop" |

<!-- src: packages/transport-http/src/create-http-host.ts:217-241, packages/transport-http/src/create-lifecycle.ts:32-44, packages/transport-http/test/lifecycle.test.ts:8, packages/transport-http/test/lifecycle.test.ts:28, packages/transport-http/test/live-socket-life.test.ts:55, packages/transport-http/test/runtime-host.test.ts:29 -->

## Steps

- **S1** Each event stream the host serves ends `going_away`, and its subscription is aborted. Each live socket closes with 1001. A stream a mounted route serves ends `going_away` when it is an event stream.
- **S2** From now on the host refuses a new request with 503 and `Retry-After: 1`. Each listener closes its idle connections and stops accepting new ones.
- **S3** The host waits until the last request in flight leaves, or until the deadline.
- **S4** A socket whose handshake finished during the wait is told to go away as well. The host waits for every goodbye and every socket to close, then closes its WebSocket server.
- **S5** At the deadline each listener closes all its connections, and each socket that has not answered is terminated.

<!-- src: packages/transport-http/src/create-http-host.ts:220-240, packages/transport-http/src/create-lifecycle.ts:19-25, packages/transport-http/src/with-stream-slot.ts:55-57 -->

## Settings and limits

- `deadlineMs`: argument of `stop()`, milliseconds; how long requests in flight and sockets have before the host cuts them. A value below 0 counts as 0.

<!-- src: packages/transport-http/src/http-host-instance.ts:8-9, packages/transport-http/src/create-http-host.ts:225-231, packages/transport-http/src/create-lifecycle.ts:38 -->

## Where to go next

- [End a stream the host serves](end-a-stream-the-host-serves.md): a stream ends `going_away`.
- [Handle a request at the host](handle-a-request-at-the-host.md): a new request meets a host that stops.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
