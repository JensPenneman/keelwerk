# Record an event

<!-- page: template=flow-page/1 head=a1eff492 -->

When an event is committed in a tenant, the reaction `recordEvent` writes one `audit.entry` row for it, once, however often its job runs.

<!-- src: packages/module-audit/src/reactions/record-event.ts:6-12, packages/module-audit/src/reactions/record-event.ts:22-53 -->

Reached from: [Audit module flows](README.md), [@keelwerk/module-audit](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An event is committed"])
  S1["Queue one job for the event"]
  S2{"Event is of tenant scope?"}
  S3{"Entry with this event id exists?"}
  S4["Build the entry from named members"]
  S5{"Subject erased before the write?"}
  S6{"Write fails with a retryable error?"}
  S7{"Event carries request metadata?"}
  E1(["E1: no write"])
  E2(["E2: no write"])
  E3(["E3: succeeded"])
  E4(["E4: retry"])
  E5(["E5: succeeded"])
  E6(["E6: succeeded"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 --> S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 -->|"yes"| E4
  S6 -->|"no"| S7
  S7 -->|"yes"| E5
  S7 -->|"no"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E4 neutral
  class E3,E5,E6 ok
```

## Endings

| End | Result      | When                                                                                     | The caller receives                                                                                        | Proved by                                                                                                                                                                                                                                                                                                                                                   |
| --- | ----------- | ---------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `no write`  | The event is of backend or deployment scope, not tenant scope.                           | No HTTP answer; the reaction returns no write and no entry is stored.                                      | [record-event.test.ts](../../test/record-event.test.ts): "an event of a backend decides nothing"                                                                                                                                                                                                                                                            |
| E2  | `no write`  | An entry with the same `eventId` exists in the tenant, as for a second job of one event. | No HTTP answer; nothing is written and the first entry stays.                                              | [delivery.test.ts](../../test/delivery.test.ts): "a copy of a finished job leaves one entry, inside and after the receipt window"; [integrity.test.ts](../../test/integrity.test.ts): "two jobs of one event still end with one entry and every job succeeded"                                                                                              |
| E3  | `succeeded` | The data subject was erased before the job wrote its entry.                              | No HTTP answer; no entry is stored and the job has no dead letter.                                         | [erasure.test.ts](../../test/erasure.test.ts): "the job of an event whose subject was erased before it ran writes nothing and ends succeeded, with no dead letter"                                                                                                                                                                                          |
| E4  | `retry`     | The write fails with an error that may be tried again.                                   | No HTTP answer; no entry yet, and a later attempt writes it.                                               | [delivery.test.ts](../../test/delivery.test.ts): "a job that fails once and is retried leaves one entry"                                                                                                                                                                                                                                                    |
| E5  | `succeeded` | The event carries its request; the job writes the entry with its metadata.               | No HTTP answer; one `audit.entry` row with actor, action, `commandId`, event type, stream and `transport`. | [alone.test.ts](../../test/alone.test.ts): "a note created over a request leaves one entry with actor, action, command id, event type, stream and request metadata"; [secrecy.test.ts](../../test/secrecy.test.ts): "remote address and user agent are sealed: the dump without receipts shows neither, the raw row holds sealed bytes, a reader sees them" |
| E6  | `succeeded` | The event carries no request, for example after its receipt was purged.                  | No HTTP answer; one `audit.entry` row without `transport`, `remoteAddress` and `userAgent`.                | [retention.test.ts](../../test/retention.test.ts): "a job that runs after its receipt was purged writes the entry without request metadata"                                                                                                                                                                                                                 |

<!-- src: packages/module-audit/src/reactions/record-event.ts:23, packages/module-audit/src/reactions/record-event.ts:24-25, packages/module-audit/src/entities/entry.ts:6-10, packages/module-audit/src/reactions/record-event.ts:45-51, packages/module-audit/test/record-event.test.ts:45, packages/module-audit/test/delivery.test.ts:28, packages/module-audit/test/integrity.test.ts:119, packages/module-audit/test/erasure.test.ts:59, packages/module-audit/test/delivery.test.ts:15, packages/module-audit/test/alone.test.ts:30, packages/module-audit/test/secrecy.test.ts:100, packages/module-audit/test/retention.test.ts:42, packages/core/src/worker/job-outcome-of-error.ts:11-21, packages/core/src/worker/job-outcome-of-error.ts:49-52 -->

## Steps

- **S1** The module observes every event (`observes: 'all'`). The reaction runs as a job, one per event and tenant, and it skips the five `audit.entry` events (created, changed, archived, erased, restored).
- **S2** Only an event of tenant scope is recorded; an entry belongs to one tenant.
- **S3** The reaction reads the entry with `eventId` equal to the event's id. The unique index on `(tenant_id, event_id)` backs this check.
- **S4** The entry copies named members only: id, type, stream, version, time, actor kind and way, and the optional `action`, `commandId` and `causationId`. Event data is never copied.
- **S5** The kernel decides nothing for an event whose subject was erased: the job ends `succeeded` with no dead letter and no entry.
- **S6** The job is attempted again after a failure that may be retried; the failed attempt leaves no entry.
- **S7** `actorId` is kept only for a service or an operator. `subject` is kept when present. `remoteAddress` and `userAgent` are kept only with a `subject` and clipped to 64 and 512 code points.

<!-- src: packages/module-audit/src/base.ts:7, packages/module-audit/src/reactions/record-event.ts:13-21, packages/module-audit/src/reactions/record-event.ts:23, packages/module-audit/src/reactions/record-event.ts:24-25, packages/module-audit/migrations/own/0001-initial.ts:217-227, packages/module-audit/src/reactions/record-event.ts:27-43, packages/module-audit/src/entities/entry.ts:6-10, packages/module-audit/src/reactions/record-event.ts:43-51, packages/module-audit/test/record-event.test.ts:58, packages/module-audit/test/alone.test.ts:56 -->

## Settings and limits

- `remoteAddress` is kept up to `64` code points and `userAgent` up to `512`; longer values are clipped to those lengths.
- No setting shapes this flow.

<!-- src: packages/module-audit/src/reactions/record-event.ts:46-51, packages/module-audit/src/lib/clip-text.ts:1-5, packages/module-audit/test/record-event.test.ts:49 -->

## Where to go next

- [Read audit entries](read-audit-entries.md): who reads the entries this flow writes.
- [Audit module flows](README.md): every flow of this package.
- [@keelwerk/module-audit](../../README.md): what the package adds and how to use it.
