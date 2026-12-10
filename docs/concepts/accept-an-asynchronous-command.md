# Accept an asynchronous command

<!-- page: template=flow-page/1 head=a1eff492 -->

An asynchronous command stores its receipt and a job in one unit and answers 202; a repeat answers from the receipt.

<!-- src: packages/core/src/effects/accept-async-command.ts:39-52, packages/core/src/effects/accept-async-command.ts:53-145, packages/core/src/effects/accept-async-command.ts:75-97, packages/transport-http/src/invoke-one.ts:81-95 -->

Reached from: [Flows](../flows/README.md), [Life of an action call](life-of-an-action-call.md), [Run and answer an action call](run-and-answer-an-action-call.md), [Start a command](start-a-command.md).

## Diagram

```mermaid
flowchart TD
  START(["Runner passes an async command on"])
  S1{"Receipt of this command id?"}
  S2{"Same principal and fingerprint?"}
  S3{"Status of the stored receipt?"}
  S4[["Take the receipt of a command"]]
  S5{"Action is core.eraseSubject?"}
  S6{"Caller holds the erasure grant?"}
  S7["Store receipt and job together"]
  S8{"Queue within its cap?"}
  S9{"Unit committed within 3 repeats?"}
  E1(["E1: core.idempotency_mismatch 422"])
  E2(["E2: ok, accepted 202"])
  E3(["E3: core.command_in_progress 409"])
  E4(["E4: continues"])
  E5(["E5: core.forbidden 403"])
  E6(["E6: core.queue_full 429"])
  E7(["E7: core.unavailable 503"])
  E8(["E8: ok, accepted 202"])
  START --> S1
  S1 -->|"exists"| S2
  S1 -->|"none"| S5
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"accepted"| E2
  S3 -->|"pending"| E3
  S3 -->|"completed or failed"| S4
  S4 --> E4
  S5 -->|"yes"| S6
  S5 -->|"no"| S7
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> S8
  S8 -->|"no"| E6
  S8 -->|"yes"| S9
  S9 -->|"no"| E7
  S9 -->|"yes"| E8
  click S4 href "take-the-receipt-of-a-command.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E2,E8 ok
  class E1,E3,E5,E6,E7 err
  class S4 link
```

Links in the diagram: [Take the receipt of a command](take-the-receipt-of-a-command.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.idempotency_mismatch` | The same id has a receipt, and the principal or the fingerprint differs. | 422 with the message "The command id was used with a different request." | none |
| E2 | `ok, accepted` | The same id has an accepted receipt of the same request. | 202 with the receipt as `value` and as `receipt`; nothing is enqueued. | [receipt-cases.ts](../../packages/testing/src/conformance/transport/receipt-cases.ts): "the same command id answers the same receipt again" |
| E3 | `core.command_in_progress` | The same id has a pending receipt of the same request. | 409 with the message "A command with this id is still running."; the error is retryable. | none |
| E4 | `continues` | The same id has a completed or failed receipt of the same request. | No answer is sent here; the stored outcome is replayed as the endings E4 to E7 of [Take the receipt of a command](take-the-receipt-of-a-command.md) describe. | none |
| E5 | `core.forbidden` | A fresh `core.eraseSubject` has no rule that allows it from a module that holds a row of the subject. | 403 with the deny rule's reason, else "No rule that allows this erasure comes from a module that holds a row of this subject in this tenant." | none |
| E6 | `core.queue_full` | The enqueue leaves more jobs in the `commands` queue than its smallest cap. | 429 with `Retry-After` 1 and "The queue is full." | none |
| E7 | `core.unavailable` | A retryable unit error repeats on every one of the 3 repeats. | 503 with "The command could not be committed after repeated attempts." | none |
| E8 | `ok, accepted` | No receipt holds this command id, so the receipt and the job are stored. | 202 with the receipt `{commandId, status accepted}` as `value` and as `receipt`; header `preference-applied: respond-async`. | [receipt-cases.ts](../../packages/testing/src/conformance/transport/receipt-cases.ts): "a command that prefers async answers 202 with its receipt and has not run"; [protocol.test.ts](../../packages/transport-http/test/protocol.test.ts): "answers 202 with the receipt as the value for an accepted command" |

<!-- src: packages/core/src/write-path/assert-same-request.ts:17-25, packages/core/src/effects/accept-async-command.ts:75-97, packages/core/src/effects/accept-async-command.ts:82-89, packages/core/src/subjects/check-erasure-grant.ts:27-43, packages/data/src/sql/queue-full.ts:7-13, packages/core/src/write-path/retry-unit.ts:43-50, packages/core/src/effects/accept-async-command.ts:49-52, packages/transport-http/src/invoke-one.ts:82-94, packages/transport-http/src/invoke-endpoint.ts:22-24, packages/data/src/sql/sql-commit-tail.ts:94-128 -->

## Steps

- **S1** The unit claims the receipt of the command id; an existing receipt is read. With no receipt, the call goes on to S5.
- **S2** The stored principal and fingerprint must equal the call's, whatever the status of the receipt.
- **S3** An `accepted` receipt answers again; a `pending` one conflicts; a `completed` or `failed` one is replayed by `replayReceipt`.
- **S4** The replay refuses, rethrows a stored failure or answers the stored value, as the page about the receipt lists.
- **S5** Only a fresh `core.eraseSubject` is checked for ownership; its job is retried without an end (`erasureRetry`).
- **S6** The erasure's rules must allow it, and one of the contributing modules must hold a row of the subject.
- **S7** One unit claims the receipt, enqueues the job on the `commands` queue with its sealed input, and appends the receipt change.
- **S8** The commit tail compares each queue the unit added to with its smallest cap.
- **S9** A serialization failure or deadlock repeats the whole unit, up to 3 times after the first run, with growing waits.

<!-- src: packages/core/src/effects/accept-async-command.ts:75-120, packages/core/src/write-path/assert-same-request.ts:17-25, packages/core/src/write-path/replay-receipt.ts:36-72, packages/core/src/subjects/check-erasure-grant.ts:27-43, packages/core/src/subjects/erasure-retry.ts:9-13, packages/data/src/sql/sql-commit-tail.ts:94-128, packages/core/src/write-path/retry-unit.ts:28-57 -->

## Settings and limits

- At most `10000` queued jobs in the `commands` queue of a scope (the deployment's `queues.commands.queued`); not in the deployment scope or for module `core`.
- `queues.commands.running`: setting, integer `0` to `2147483647`, default `4`; the cap of the lane that the job joins.
- `queues.commands.weight`: setting, integer `1` to `2147483647`, default `1`; the weight that divides the lane's share in the fair take.
- At most `1h` between retries of a `core.eraseSubject` job, which has no end; the gaps grow from a second.
- At most `3` repeats of the unit after its first run, so `4` runs in all.

<!-- src: packages/core/src/effects/accept-async-command.ts:98, packages/core/src/effects/accept-async-command.ts:114, packages/core/src/effects/accept-async-command.ts:110, packages/core/src/quotas/queued-cap-of.ts:8-15, packages/core/src/quotas/queue-quota-entry.ts:5-7, packages/core/src/quotas/queue-quota-entry.ts:22-25, packages/core/src/runtime/deployment-definition.ts:71-78, packages/core/src/quotas/lane-limits-of.ts:18-33, packages/core/src/quotas/queue-member-bounds.ts:4-8, packages/core/src/subjects/erasure-retry.ts:9-13, packages/core/src/write-path/retry-unit.ts:6-7 -->

## Where to go next

- [Take the receipt of a command](take-the-receipt-of-a-command.md): the stored outcome of a finished receipt is replayed there.
- [Start a command](start-a-command.md): the part that hands an asynchronous command over to this one.
- [Run and answer an action call](run-and-answer-an-action-call.md): the part that runs the command under its deadline.
- [Life of an action call](life-of-an-action-call.md): every step of a call, from start to answer.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
