# Subscribe over a WebSocket

<!-- page: template=flow-page/1 head=a1eff492 -->

With `live` set to `websocket`, a subscription opens one `keelwerk.live.v1` socket, greets the server and subscribes as `s1`.

<!-- src: packages/client/src/websocket/open-socket-leg.ts:82-111, packages/client/src/subscribe-remote.ts:26 -->

Reached from: [Client flows](README.md), [@keelwerk/client](../../README.md), [Subscribe to a stream](subscribe-to-a-stream.md).

## Diagram

```mermaid
flowchart TD
  START(["A subscription opens a socket"])
  S1["Open the socket, send hello"]
  S2{"Server sends an error before ready?"}
  S3{"Socket closes before ready?"}
  S4["Ask the deployment by plain request"]
  S5{"Deployment answers, not an outage?"}
  S6{"Early closes exceed retry.retries?"}
  S7["Send subscribe, wait for first answer"]
  S8{"First answer is an error?"}
  S9{"Socket closes or caller returns?"}
  E1(["E1: an error code"])
  E2(["E2: core.unavailable 503"])
  E3(["E3: core.live_unavailable 503"])
  E4(["E4: peer left"])
  E5(["E5: ended"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S7
  S4 --> S5
  S5 -->|"no"| E2
  S5 -->|"yes"| S6
  S6 -->|"yes"| E3
  S6 -->|"no"| E2
  S7 --> S8
  S8 -->|"yes"| E1
  S8 -->|"no"| S9
  S9 -->|"socket closes"| E4
  S9 -->|"caller returns"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START neutral
  class E4,E5 neutral
  class E1,E2,E3 err
```

## Endings

| End | Result                  | When                                                                                                                       | The caller receives                                                                                                             | Proved by                                                                                                                                                                                                                                                                                                                                                              |
| --- | ----------------------- | -------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | an error code           | The server answers the greeting or the subscription with an error before the first frame.                                  | The error's own code, kind and message, with the status of its kind.                                                            | [remote-socket-refused-reopen.test.ts](../../test/live/remote-socket-refused-reopen.test.ts): "ends the subscription when the refusal is not one a reopen can outlast"; [remote-socket-refused-reopen.test.ts](../../test/live/remote-socket-refused-reopen.test.ts): "is retried like the same refusal on the server-sent events leg, from the last token"            |
| E2  | `core.unavailable`      | The socket closes before it is ready and the deployment is in an outage, or the count of early closes is within the limit. | 503: "The live connection closed before it was ready."; the subscription reopens.                                               | [remote-socket-refused-reopen.test.ts](../../test/live/remote-socket-refused-reopen.test.ts): "does not reopen for ever after frames were received: the fourth close in a row ends it"                                                                                                                                                                                 |
| E3  | `core.live_unavailable` | The socket closed before it was ready more than `retry.retries` times in a row while the deployment answered.              | 503: "The live connection closed before it was ready" the count "times in a row while the deployment answered a plain request." | [remote-socket-refused-reopen.test.ts](../../test/live/remote-socket-refused-reopen.test.ts): "does not reopen for ever after frames were received: the fourth close in a row ends it"; [remote-socket-refused-reopen.test.ts](../../test/live/remote-socket-refused-reopen.test.ts): "counts closes in a row only: a socket that became ready starts the count again" |
| E4  | `peer left`             | The socket closes after the first answer.                                                                                  | The events end; the subscription reopens from its last token.                                                                   | [remote-socket.test.ts](../../test/live/remote-socket.test.ts): "reopens from the last token after the connection closed: the loan lent meanwhile arrives"                                                                                                                                                                                                             |
| E5  | `ended`                 | The subscription is closed or the caller aborts after the first answer.                                                    | On close the leg sends `unsubscribe` for `s1`; an abort sends none. Both close the socket with code 1000.                       | `packages/client/src/websocket/open-socket-leg.ts:166-172`                                                                                                                                                                                                                                                                                                             |

<!-- src: packages/client/src/websocket/open-socket-leg.ts:136-145, packages/client/src/websocket/open-socket-leg.ts:146-153, packages/client/src/websocket/open-socket-leg.ts:166-172, packages/client/src/websocket/open-socket-leg.ts:220-252, packages/client/test/live/remote-socket-refused-reopen.test.ts:121, packages/client/test/live/remote-socket-refused-reopen.test.ts:78, packages/client/test/live/remote-socket-refused-reopen.test.ts:190, packages/client/test/live/remote-socket-refused-reopen.test.ts:227, packages/client/test/live/remote-socket.test.ts:64 -->

## Steps

- **S1** The socket opens at the origin with the scheme `ws` or `wss`, path `/_keelwerk/v1/live` and protocol `keelwerk.live.v1`. On open the client sends `hello` with `token`, `backend`, `tenant` when set, and `apiVersion`. A caller that already aborted gets its abort reason.
- **S2** An `error` message before `welcome` is the refusal of the greeting; the surface is loaded to decode it.
- **S3** A WebSocket shows no status, so a refused upgrade and a host that is down look the same: both close the socket.
- **S4** The plain request goes to the same address without the upgrade.
- **S5** A network failure and the statuses 408, 502, 503 and 504 are an outage and are never counted.
- **S6** The count of early closes restarts at 0 when a socket of this leg becomes ready.
- **S7** After `welcome` the client sends `subscribe` with the id `s1`, `action`, and `input` and `after` when present. The leg resolves at the first answer to `s1`.
- **S8** An `error` as the first answer refuses the leg as in S2.
- **S9** A close of the socket ends the events; a call of `return` sends `unsubscribe` for `s1` first. Text messages that are no JSON, have no `type`, or carry another id are ignored. `data`, `head`, `reset`, `gap`, `error` and `end` messages become the same events as on the server-sent events carrier.

<!-- src: packages/client/src/websocket/open-socket-leg.ts:10-11, packages/client/src/websocket/open-socket-leg.ts:60-64, packages/client/src/websocket/open-socket-leg.ts:104-107, packages/client/src/websocket/open-socket-leg.ts:136-145, packages/client/src/websocket/open-socket-leg.ts:174-216, packages/client/src/websocket/open-socket-leg.ts:48-58, packages/client/src/websocket/open-socket-leg.ts:72-80, packages/client/src/websocket/open-socket-leg.ts:220-240, packages/client/src/outage-statuses.ts:2 -->

## Settings and limits

- `live`: setting, `'sse'` or `'websocket'`, default `'sse'`; `'websocket'` selects this carrier.
- `retry.retries`: setting, integer, default `3`; early closes in a row allowed before `core.live_unavailable`.
- `webSocket`: option, a function that opens the socket; default the platform `WebSocket`.

<!-- src: packages/client/src/remote-client-options.ts:18-27, packages/client/src/create-retry-policy.ts:24, packages/client/src/websocket/open-socket-leg.ts:108-111 -->

## Where to go next

- [Subscribe to a stream](subscribe-to-a-stream.md): what a failed open leads to and how items are decoded.
- [Subscribe over server-sent events](subscribe-over-server-sent-events.md): the default carrier.
- [Client flows](README.md): every flow of this package.
- [@keelwerk/client](../../README.md): what the package adds and how to use it.
