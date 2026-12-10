# Read event wake-ups

<!-- page: template=flow-page/1 head=a1eff492 -->

A reader of the change feed asks for wake-ups and receives the scopes that gained events, from notifications and from polling.

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:153-235 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Send a wake-up after commit](send-a-wake-up-after-commit.md).

## Diagram

```mermaid
flowchart TD
  START(["A reader asks for event wake-ups"])
  S1{"Caller aborted or feed closed?"}
  S2{"Notify is on?"}
  S3[["Poll the heads"]]
  S4["Register the listener and start polling"]
  S5[["Keep a listen connection"]]
  S6{"Payload lists scopes?"}
  S7["List every scope that has events"]
  S8["Merge the scopes into the pending wake-up"]
  S9["Yield the pending wake-ups"]
  E1(["E1: ended"])
  E2(["E2: ended"])
  E3(["E3: ended"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| S3
  S3 --> E2
  S2 -->|"yes"| S4
  S4 --> S5
  S5 --> S6
  S6 -->|"yes"| S8
  S6 -->|"no"| S7
  S7 --> S8
  S8 --> S9
  S9 --> E3
  click S3 href "poll-the-heads.md"
  click S5 href "keep-a-listen-connection.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3 neutral
  class S3,S5 link
```

Links in the diagram: [Poll the heads](poll-the-heads.md), [Keep a listen connection](keep-a-listen-connection.md).

## Endings

| End | Result  | When                                                                       | The caller receives                                                    | Proved by                                                                                                                                                                                                                                                                             |
| --- | ------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ended` | The caller's signal is already aborted, or the adapter is closed.          | No HTTP answer; a stream that ends at once and opens no connection.    | [postgres-change-feed.test.ts](../../src/postgres-change-feed.test.ts): "a wake with a signal that is already aborted ends at once, in both modes"; [postgres-change-feed.test.ts](../../src/postgres-change-feed.test.ts): "a wake after close ends at once and opens no connection" |
| E2  | `ended` | The feed polls only and the caller's signal aborts, or the adapter closes. | No HTTP answer; the stream carried the polled wake-ups until it ended. | `packages/adapter-postgres/src/postgres-change-feed.ts:158-160`                                                                                                                                                                                                                       |
| E3  | `ended` | The caller's signal aborts, or the adapter closes, while the stream runs.  | No HTTP answer; the stream ends and the listener is removed.           | `packages/adapter-postgres/src/postgres-change-feed.ts:212-234`                                                                                                                                                                                                                       |

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:155-161, packages/adapter-postgres/src/postgres-change-feed.ts:212-234, packages/adapter-postgres/src/postgres-change-feed.test.ts:27, packages/adapter-postgres/src/postgres-change-feed.test.ts:36 -->

## Steps

- **S1** The caller's signal and the adapter's close signal are joined; either one ends the stream. A close also ends every stream that is open.
- **S2** With `notify` off the feed reports its level as `poll` and opens no connection.
- **S3** The polling feed supplies the wake-ups. A lost notification costs at most one polling interval.
- **S4** The listener sits in a set that every notification of `kw_events` reaches. Polling runs beside it and feeds the same pending set.
- **S5** The `LISTEN` session opens at the first reader and is shared. If it cannot open, a warning is logged and polling still delivers the wake-ups.
- **S6** A payload is `<namespace>:<scope>,<scope>` or `<namespace>:*`. A payload without a colon, or for a namespace the reader did not ask for, is ignored.
- **S7** A namespace-wide payload lists the scopes with events, `1000` at a time, and wakes with all of them. If the listing fails, a warning is logged and polling recovers the wake-up.
- **S8** Scopes of one namespace merge, so a wake-up may repeat a scope that polling named already.
- **S9** The stream waits while nothing is pending and yields each pending namespace with its scope ids.

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:156-161, packages/adapter-postgres/src/postgres-change-feed.ts:153-154, packages/adapter-postgres/src/postgres-change-feed.ts:196-211, packages/adapter-postgres/src/postgres-change-feed.ts:96-108, packages/adapter-postgres/src/postgres-change-feed.ts:174-193, packages/adapter-postgres/src/postgres-change-feed.ts:134-141, packages/adapter-postgres/src/postgres-change-feed.ts:165-172, packages/adapter-postgres/src/postgres-change-feed.ts:212-228 -->

## Settings and limits

- `accelerations.notify`: setting, boolean, default `true`; `false` leaves polling only.
- At most `1000` scopes per read of the heads.

<!-- src: packages/adapter-postgres/src/switched-off-accelerations.ts:10, packages/adapter-postgres/src/postgres-change-feed.ts:25 -->

## Where to go next

- [Poll the heads](poll-the-heads.md): the recovery path that never loses an event.
- [Keep a listen connection](keep-a-listen-connection.md): the session that receives the notifications.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
