# Poll the heads

<!-- page: template=flow-page/1 head=a1eff492 -->

A reader of the change feed has the heads of its namespaces polled every second, so a lost notification costs latency and never an event.

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:68-82, packages/adapter-postgres/src/poll-heads.ts:8-16, packages/data/src/fallbacks/poll-change-feed.ts:15-63 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Read event wake-ups](read-event-wake-ups.md).

## Diagram

```mermaid
flowchart TD
  START(["A reader needs the heads polled"])
  S1{"Signal aborted?"}
  S2["Read moved scopes in a read-only unit"]
  S3{"Read succeeds?"}
  S4{"Any scope moved?"}
  E1(["E1: ended"])
  E2(["E2: left for next run"])
  E3(["E3: done"])
  E4(["E4: nothing to do"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2,E4 neutral
```

## Endings

| End | Result              | When                                                                     | The caller receives                                                                                                                 | Proved by                                                                                                                                                                                                                                                                                    |
| --- | ------------------- | ------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ended`             | The signal of the reader aborts, between two rounds or during the pause. | No HTTP answer; the polling stream ends.                                                                                            | `packages/data/src/fallbacks/poll-change-feed.ts:49-52`                                                                                                                                                                                                                                      |
| E2  | `left for next run` | Reading the heads of a namespace fails.                                  | No HTTP answer; a warning "postgres feed: polling the heads failed" with the namespace and the message; the next round tries again. | [poll-change-feed.test.ts](../../../data/test/poll-change-feed.test.ts): "a failing poll is reported and the next round carries on"                                                                                                                                                          |
| E3  | `done`              | At least one scope has events past the marks.                            | No HTTP answer; a wake-up with the namespace and the ids of the moved scopes.                                                       | [poll-change-feed.test.ts](../../../data/test/poll-change-feed.test.ts): "the first poll names every scope with events, later polls the scopes that moved since"; [notifier.postgres.test.ts](../../test/notifier.postgres.test.ts): "a lost notification is recovered by polling the heads" |
| E4  | `nothing to do`     | No scope of the namespace moved.                                         | No HTTP answer; no wake-up; the reader sleeps one interval.                                                                         | `packages/data/src/fallbacks/poll-change-feed.ts:55`                                                                                                                                                                                                                                         |

<!-- src: packages/data/src/fallbacks/poll-change-feed.ts:49-62, packages/adapter-postgres/src/postgres-change-feed.ts:76-81, packages/data/test/poll-change-feed.test.ts:61, packages/data/test/poll-change-feed.test.ts:32, packages/adapter-postgres/test/notifier.postgres.test.ts:112, packages/data/src/fallbacks/poll-change-feed.ts:55 -->

## Steps

- **S1** The loop runs while the signal is open. Each namespace the reader asked for is visited in turn.
- **S2** The query is `movedScopes` in a read-only unit at namespace level, with the reason "change feed: poll the heads". It names the scopes whose head moved past the marks the reader holds.
- **S3** Heads are read `1000` scopes at a time. A failed read is reported and repeated; the marks stay as they were.
- **S4** The marks start empty, so the first wake-up of a namespace names every scope that has events. Each wake-up after it names the scopes that moved since.

<!-- src: packages/data/src/fallbacks/poll-change-feed.ts:42-56, packages/adapter-postgres/src/poll-heads.ts:8-16, packages/data/src/fallbacks/poll-change-feed.ts:19-39, packages/data/src/fallbacks/poll-change-feed.ts:43-45 -->

## Settings and limits

- The pause between two rounds is `1000` ms after a good round.
- After failed rounds the pause grows from `1000` ms, doubling up to a cap of `10000` ms, then a jitter of 20 % either way, and is never shorter than the interval. A good round starts the count again.
- At most `1000` scopes per query.

<!-- src: packages/adapter-postgres/src/postgres-change-feed.ts:74-75, packages/data/src/fallbacks/poll-change-feed.ts:58-61, packages/core/src/runtime/background-retry-ms.ts:1-17, packages/data/test/poll-change-feed.test.ts:80, packages/data/test/poll-change-feed.test.ts:128 -->

## Where to go next

- [Read event wake-ups](read-event-wake-ups.md): the polled wake-ups join the notified ones.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
