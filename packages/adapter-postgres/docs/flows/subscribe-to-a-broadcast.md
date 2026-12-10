# Subscribe to a broadcast

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller subscribes to a channel and reads the payloads published on it, in order, until the subscription ends.

<!-- src: packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:205-221 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Create the adapter](create-the-adapter.md), [Publish a broadcast](publish-a-broadcast.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller subscribes to a channel"])
  S1{"Channel is valid?"}
  S2{"Closed, or signal aborted?"}
  S3["Register and open the listen session"]
  S4{"Listen session is down?"}
  S5{"Subscriber keeps up?"}
  S6{"Listen session stays up?"}
  S7["Yield payloads until it ends"]
  E1(["E1: core.validation 422"])
  E2(["E2: ok 200"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: core.unavailable 503"])
  E5(["E5: core.unavailable 503"])
  E6(["E6: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E6 ok
  class E1,E3,E4,E5 err
```

## Endings

| End | Result             | When                                                                                       | The caller receives                                                                               | Proved by                                                                                                                                                                                                                                                                                           |
| --- | ------------------ | ------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.validation`  | The channel is empty, over 200 UTF-16 code units, malformed, or holds a newline or U+0000. | A thrown error naming the rule, such as "a broadcast channel is 1 to 200 UTF-16 code units".      | none                                                                                                                                                                                                                                                                                                |
| E2  | `ok`               | The adapter is closed or the signal is already aborted.                                    | No HTTP answer; an iterable that ends at once, with no error.                                     | none                                                                                                                                                                                                                                                                                                |
| E3  | `core.unavailable` | The listen session is down when the caller subscribes.                                     | An iterable that throws: "The broadcast connection was lost."                                     | none                                                                                                                                                                                                                                                                                                |
| E4  | `core.unavailable` | More than 1024 payloads wait unread.                                                       | The iterable throws: "The broadcast subscriber fell behind."; the queue is dropped.               | [broadcast.postgres.test.ts](../../test/broadcast.postgres.test.ts): "a subscriber more than 1,024 payloads behind ends with unavailable"                                                                                                                                                           |
| E5  | `core.unavailable` | The listen session is lost, or its heartbeat finds the peer gone.                          | Every open iterable throws: "The broadcast connection was lost."; a new subscribe receives again. | [broadcast.postgres.test.ts](../../test/broadcast.postgres.test.ts): "a terminated listen session ends every open iterable with unavailable and a new subscribe receives again"                                                                                                                     |
| E6  | `ok`               | The signal aborts, the caller stops reading, or the adapter closes.                        | No HTTP answer; the iterable ends with no error and drops any queued payloads.                    | [broadcast.postgres.test.ts](../../test/broadcast.postgres.test.ts): "an aborted signal and close end the iterable without an error"; [broadcast.postgres.test.ts](../../test/broadcast.postgres.test.ts): "a subscription aborted with payloads still queued ends at once and yields none of them" |

<!-- src: packages/core/src/storage/check-broadcast-channel.ts:8-18, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:205-221, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:92-94, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:151, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:181-185, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:226-228, packages/adapter-postgres/test/broadcast.postgres.test.ts:53, packages/adapter-postgres/test/broadcast.postgres.test.ts:69, packages/adapter-postgres/test/broadcast.postgres.test.ts:109, packages/adapter-postgres/test/broadcast.postgres.test.ts:166 -->

## Steps

- **S1** The same channel rules as for publishing apply.
- **S2** An empty iterable is returned without a connection.
- **S3** The first subscription opens one `LISTEN kw_broadcast` session per process; every further subscription shares it.
- **S4** A lost session is opened again after a jittered pause; until it is listening again, each new subscription fails at once.
- **S5** Each subscriber has its own queue of at most 1024 payloads and its own copy of the bytes.
- **S6** The session only reads; a heartbeat every 5000 ms with 3000 ms to answer finds a peer that vanished.
- **S7** A text that does not parse is dropped with a warning, and a payload goes only to subscribers of its channel, in publish order.

<!-- src: packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:205-221, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:167-187, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:16-17, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:153-164, packages/adapter-postgres/test/broadcast-session.postgres.test.ts:19, packages/adapter-postgres/test/broadcast.postgres.test.ts:29 -->

## Settings and limits

- At most `1024` unread payloads per subscriber.
- The heartbeat runs every `5000` ms and waits `3000` ms for an answer.
- The url must reach a session, a direct connection or a session-mode pooler, whatever `accelerations.notify` says.

<!-- src: packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:16-17, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:139-141 -->

## Where to go next

- [Publish a broadcast](publish-a-broadcast.md): the sending side of the channel.
- [Keep a listen connection](keep-a-listen-connection.md): the session the subscription reads from.
- [Close the broadcast](close-the-broadcast.md): the adapter ends every open subscription.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
