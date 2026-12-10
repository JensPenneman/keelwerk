# Send a wake-up after commit

<!-- page: template=flow-page/1 head=a1eff492 -->

A unit of work commits; the adapter tells every process of the database which scopes gained events and which queues gained jobs.

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:119-138, packages/adapter-postgres/src/postgres-change-feed.ts:258-275 -->

Reached from: [PostgreSQL adapter flows](README.md), [@keelwerk/adapter-postgres](../../README.md), [Run a unit of work](run-a-unit-of-work.md).

## Diagram

```mermaid
flowchart TD
  START(["A unit of work commits"])
  S1{"Unit may write?"}
  S2{"Events appended or jobs readied?"}
  S3{"Notify is on and adapter open?"}
  S4["Collect the report for 50 ms"]
  S5["Build one payload per namespace"]
  S6["Send pg_notify on its own connection"]
  S7{"Send succeeds?"}
  E1(["E1: nothing to do"])
  E3(["E3: done"])
  E2(["E2: left for next run"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 -->|"no"| E2
  S7 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 neutral
```

## Endings

| End | Result              | When                                                                                                                                    | The caller receives                                                                                                         | Proved by                                                                                                                                                                                                                                                                                                      |
| --- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do`     | The unit is read-only or rolled back, appended no event and readied no job, the change feed has `notify` off, or the adapter is closed. | No HTTP answer; nothing is sent and no connection opens.                                                                    | [notifier.postgres.test.ts](../../test/notifier.postgres.test.ts): "a rolled-back unit and a read-only unit send nothing"; [accelerations-off.postgres.test.ts](../../test/accelerations-off.postgres.test.ts): "units still run and commit events, send no NOTIFY and open no LISTEN session"                 |
| E2  | `left for next run` | The send fails, such as a lost connection.                                                                                              | No HTTP answer; a warning "postgres notifier: a wake-up was not sent" with the message; the unit's own result is unchanged. | [notifier.test.ts](../../src/notifier.test.ts): "a failed send is reported and does not stop the next namespace"                                                                                                                                                                                               |
| E3  | `done`              | The notifier sends its payload on `kw_events` for events or on `kw_jobs` for jobs.                                                      | No HTTP answer; every process that listens on the channel receives the payload.                                             | [notifier.postgres.test.ts](../../test/notifier.postgres.test.ts): "a commit that appended events sends one wake-up naming the namespace and the scope"; [notifier.postgres.test.ts](../../test/notifier.postgres.test.ts): "a burst of commits in two scopes is coalesced into a few wake-ups that name both" |

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:125-134, packages/adapter-postgres/src/postgres-change-feed.ts:260-275, packages/adapter-postgres/src/notifier.ts:39-54, packages/adapter-postgres/src/postgres-change-feed.ts:147-151, packages/adapter-postgres/test/notifier.postgres.test.ts:66, packages/adapter-postgres/test/accelerations-off.postgres.test.ts:68, packages/adapter-postgres/test/notifier.postgres.test.ts:51, packages/adapter-postgres/test/notifier.postgres.test.ts:79, packages/adapter-postgres/src/notifier.test.ts:50 -->

## Steps

- **S1** The callback is registered only for a unit that may write, and it runs after the commit, never inside the transaction. After a rollback it does not run.
- **S2** Events count when the unit has a scope id (a tenant, backend or deployment unit) and appended at least one event. Jobs count when the unit made jobs takeable.
- **S3** With `accelerations.notify` set to `false` the feed sends nothing. After a close it sends nothing either.
- **S4** Reports of one namespace collect in one window of `50` ms. The window opens at the first report, so an idle process holds no timer.
- **S5** Events: `<namespace>:<scope>,<scope>`. Jobs: `<namespace>:<queue>,<queue>`, with each queue name percent-encoded. A list over `7500` bytes, or one that names `*`, becomes `<namespace>:*`. A job report that names no queues is `*`.
- **S6** The sender connection opens at the first send, outside the pool, so a busy pool never delays a wake-up. Events go on `kw_events`, jobs on `kw_jobs`. The connection is dropped after an error and the next send opens another.
- **S7** A failed send is logged and the next namespace is still sent. The reader that missed an event wake-up recovers it by polling; the workers' own poll recovers a missed job wake-up.

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:119-134, packages/adapter-postgres/src/unit-scope-id.ts:5-14, packages/adapter-postgres/src/postgres-change-feed.ts:260-275, packages/adapter-postgres/src/notifier.ts:30-65, packages/adapter-postgres/src/encode-job-queue.ts:6-8, packages/adapter-postgres/src/every-queue.ts:2, packages/adapter-postgres/src/notify-sender.ts:25-81, packages/adapter-postgres/src/postgres-change-feed.ts:56-66 -->

## Settings and limits

- `accelerations.notify`: setting, boolean, default `true`; `false` sends no wake-up and opens no `LISTEN` session.
- At most one payload per namespace leaves in a window of `50` ms.
- A payload over `7500` bytes becomes namespace-wide; `NOTIFY` itself holds fewer than `8000`.
- A send that takes over `5000` ms fails.

<!-- src: packages/adapter-postgres/src/switched-off-accelerations.ts:5-11, packages/adapter-postgres/src/notifier.ts:31-32, packages/adapter-postgres/src/notify-sender.ts:47 -->

## Where to go next

- [Read event wake-ups](read-event-wake-ups.md): a reader receives the payload on `kw_events`.
- [Read job wake-ups](read-job-wake-ups.md): a worker receives the payload on `kw_jobs`.
- [PostgreSQL adapter flows](README.md): every flow of this package.
- [@keelwerk/adapter-postgres](../../README.md): what the package adds and how to use it.
