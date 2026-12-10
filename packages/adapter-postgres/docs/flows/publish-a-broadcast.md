# Publish a broadcast

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller publishes bytes on a channel; every process of the database that subscribes to that channel receives them.

<!-- src: packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:189-204 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Create the adapter](create-the-adapter.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller publishes on a channel"])
  S1{"Channel is valid?"}
  S2{"Text is under 8,000 bytes?"}
  S3{"Broadcast is closed?"}
  S4["Send pg_notify on kw_broadcast"]
  S5{"Send succeeds?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.payload_too_large 413"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: core.unavailable 503"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 --> S5
  S5 -->|"no"| E4
  S5 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result                   | When                                                                                       | The caller receives                                                                                              | Proved by                                                                                                                                                           |
| --- | ------------------------ | ------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.validation`        | The channel is empty, over 200 UTF-16 code units, malformed, or holds a newline or U+0000. | A rejection naming the rule, such as "a broadcast channel is 1 to 200 UTF-16 code units".                        | none                                                                                                                                                                |
| E2  | `core.payload_too_large` | The channel, a newline and the base64 payload come to 8000 bytes or more.                  | A rejection: "The broadcast on <channel> is <n> bytes; a notification holds fewer than 8,000."; nothing is sent. | [broadcast.postgres.test.ts](../../test/broadcast.postgres.test.ts): "a payload of 8,000 bytes or more is refused before sending with core.payload_too_large"       |
| E3  | `core.unavailable`       | The adapter was closed.                                                                    | A rejection: "The broadcast is closed."                                                                          | none                                                                                                                                                                |
| E4  | `core.unavailable`       | The notify connection fails or the send takes over 5000 ms.                                | A rejection: "The broadcast could not be sent.", with the cause.                                                 | none                                                                                                                                                                |
| E5  | `ok`                     | The notification is sent.                                                                  | No HTTP answer; the call resolves with no value.                                                                 | [broadcast.postgres.test.ts](../../test/broadcast.postgres.test.ts): "a payload published by one adapter reaches a subscriber of the other and the publisher's own" |

<!-- src: packages/core/src/storage/check-broadcast-channel.ts:8-18, packages/core/src/storage/broadcast-notification.ts:16-28, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:190-203, packages/adapter-postgres/src/notify-sender.ts:47, packages/adapter-postgres/test/broadcast.postgres.test.ts:17, packages/adapter-postgres/test/broadcast.postgres.test.ts:45 -->

## Steps

- **S1** The channel and the text are built together: `<channel>` and a newline, then the payload in base64.
- **S2** The limit counts the channel, the newline and the base64 characters.
- **S3** After a close, a valid publish is refused.
- **S4** The send runs outside every unit, on its own connection, opened at the first send; `pg_notify` carries the text as a parameter. The connection is dropped after an error and the next send opens another.
- **S5** Payloads are neither signed nor sealed, and row-level security does not apply. Any role that connects to the database can listen on `kw_broadcast` and read them.

<!-- src: packages/core/src/storage/broadcast-notification.ts:16-28, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:191-200, packages/adapter-postgres/src/notify-sender.ts:25-81, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:129-138 -->

## Settings and limits

- At most 7999 bytes in one text, counted as in S2.
- `applicationName`: setting, string, default `keelwerk`; the send session is tagged `<applicationName>-broadcast-notify`.

<!-- src: packages/core/src/storage/broadcast-notification.ts:4-19, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:105, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:144 -->

## Where to go next

- [Subscribe to a broadcast](subscribe-to-a-broadcast.md): the receiving side of the channel.
- [Close the broadcast](close-the-broadcast.md): a publish after the close is refused.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
