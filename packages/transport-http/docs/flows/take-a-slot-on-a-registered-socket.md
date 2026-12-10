# Take a slot on a registered socket

<!-- page: template=flow-page/1 head=a1eff492 -->

A handler asks the host for a subscription slot or a call slot on its socket; the host bounds both and gives the slot back once.

<!-- src: packages/transport-http/src/socket-session-of.ts:85-126, packages/transport-http/src/socket-subscription-room.ts:4-16 -->

Reached from: [HTTP transport flows](README.md), [@keelwerk/transport-http](../../README.md), [Open a session on a registered socket](open-a-session-on-a-registered-socket.md).

## Diagram

```mermaid
flowchart TD
  START(["A handler asks for a slot"])
  S1{"A subscription slot?"}
  S2{"The id is free on this socket?"}
  S3{"The socket has room?"}
  S4{"The host's bounds have room?"}
  S5["Keep the subscription under its id"]
  S6{"Fewer calls wait than the bound?"}
  S7["Count the call"]
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.quota_exceeded 429"])
  E3(["E3: core.quota_exceeded 429"])
  E4(["E4: ok"])
  E5(["E5: core.quota_exceeded 429"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no, a call"| S6
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> E4
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4,E6 ok
  class E1,E2,E3,E5 err
```

## Endings

| End | Result                   | When                                                                   | The caller receives                                                                                                                    | Proved by                                                                                                                                                                      |
| --- | ------------------------ | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.malformed_request` | The subscription id is open on this socket already.                    | The call throws an error with an issue on `id`: "This id is open on this socket."; the handler decides what the client sees.           | [registered-socket.test.ts](../../test/registered-socket.test.ts): "a second subscription id is malformed and one past the cap is quota_exceeded"                              |
| E2  | `core.quota_exceeded`    | The socket holds `liveSocket.maxSubscriptionsPerSocket` subscriptions. | The call throws "Too many subscriptions are open on this socket."; no slot is taken.                                                   | [registered-socket.test.ts](../../test/registered-socket.test.ts): "a second subscription id is malformed and one past the cap is quota_exceeded"                              |
| E3  | `core.quota_exceeded`    | A bound of the tenant, the process or the anonymous address is full.   | The call throws "Too many streams are open."; the subscription counts nowhere.                                                         | `packages/transport-http/src/create-stream-limits.ts:55-62`                                                                                                                    |
| E4  | `ok`                     | Every check passes.                                                    | The call answers a signal and a `release`; the signal aborts when the socket ends or the version retires, and the slot goes back once. | [registered-socket.test.ts](../../test/registered-socket.test.ts): "a second subscription id is malformed and one past the cap is quota_exceeded"                              |
| E5  | `core.quota_exceeded`    | Calls waiting reach `liveSocket.maxPendingInvokes`.                    | The call throws "Too many calls are running on this socket."; no slot is taken.                                                        | [registered-socket-calls.test.ts](../../test/registered-socket-calls.test.ts): "a call slot is bounded by maxPendingInvokes, given back once, and a TypeError before the open" |
| E6  | `ok`                     | The count is below the bound.                                          | The call answers a `release`; a second release frees no second place.                                                                  | [registered-socket-calls.test.ts](../../test/registered-socket-calls.test.ts): "a call slot is bounded by maxPendingInvokes, given back once, and a TypeError before the open" |

<!-- src: packages/transport-http/src/socket-subscription-room.ts:5-15, packages/transport-http/src/take-socket-slot.ts:8-12, packages/transport-http/src/create-stream-limits.ts:55-62, packages/transport-http/src/socket-session-of.ts:85-126, packages/transport-http/test/registered-socket.test.ts:117, packages/transport-http/test/registered-socket-calls.test.ts:12 -->

## Steps

- **S1** A slot is asked for after `open` has answered ok. Before that, or after a refused `open`, both calls throw a `TypeError` and take no slot.
- **S2** An id names one subscription on the socket; a client cannot open two under one id.
- **S3** The socket holds at most `liveSocket.maxSubscriptionsPerSocket` subscriptions.
- **S4** The host counts the subscription against its tenant and the process; an anonymous caller counts against its address and the tenant's anonymous bound too.
- **S5** The subscription is kept under its id. Aborting it, ending the socket or a retired version gives the slot back once.
- **S6** Calls hold one slot each while they run; the bound is `liveSocket.maxPendingInvokes`.
- **S7** A call slot goes back with its first `release`.

<!-- src: packages/transport-http/src/socket-session-of.ts:86, packages/transport-http/src/socket-session-of.ts:111, packages/transport-http/src/socket-session-of.ts:94-108, packages/transport-http/src/create-stream-limits.ts:29-39, packages/transport-http/src/socket-session-of.ts:112-125, packages/transport-http/test/registered-socket.test.ts:148 -->

## Settings and limits

- `liveSocket.maxSubscriptionsPerSocket`: option of `httpHost`, default `100`; subscriptions of one socket.
- `liveSocket.maxPendingInvokes`: option of `httpHost`, default `32`; calls waiting on one socket.
- `live.maxStreamsPerTenant`, `live.maxAnonymousStreamsPerTenant` and `live.maxStreams`: options of `httpHost`, defaults `1000`, `200` and `10000`; counted for subscriptions too.

<!-- src: packages/transport-http/src/create-http-host.ts:65-68, packages/transport-http/src/create-http-host.ts:81, packages/transport-http/src/create-http-host.ts:85 -->

## Where to go next

- [Open a session on a registered socket](open-a-session-on-a-registered-socket.md): the open that comes first.
- [Serve a registered socket](serve-a-registered-socket.md): the life of the socket.
- [HTTP transport flows](README.md): every flow of this package.
- [@keelwerk/transport-http](../../README.md): what the package adds and how to use it.
