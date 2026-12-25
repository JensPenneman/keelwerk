# Write rows, events and reactions

<!-- page: template=flow-page/1 head=a1eff492 -->

The execute stage runs a command: its decision becomes rows and events in one unit with inline reactions, charges and item checks, which then commits.

<!-- src: packages/core/src/invoker/stages/execute.ts:68-98, packages/core/src/pipeline/attempt-command.ts:117-329 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Run and answer an action call](run-and-answer-an-action-call.md), [Take the receipt of a command](take-the-receipt-of-a-command.md).

## Diagram

```mermaid
flowchart TD
  START(["The execute stage runs a command"])
  S1[["Load the target and decide"]]
  S2["Write rows, events and charges"]
  S3{"Item rules allow the post-images?"}
  S4{"Nested isolation allowed?"}
  S5{"Reaction nests within 8 levels?"}
  S6["Run inline reactions and effects"]
  S7["Seal output, complete receipt"]
  S8{"Stream versions, queue and counters hold?"}
  S9["Commit then run afterCommit callbacks"]
  S10{"Unit raised a retryable error?"}
  S11{"Repeats left?"}
  E1(["E1: core.unavailable 503"])
  E2(["E2: core.version_mismatch 412"])
  E3(["E3: core.quota_exceeded 429"])
  E4(["E4: core.queue_full 429"])
  E5(["E5: core.forbidden 403"])
  E6(["E6: core.reaction_depth 500"])
  E7(["E7: core.internal 500"])
  E8(["E8: continues"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E5
  S3 -->|"yes"| S4
  S4 -->|"no"| E7
  S4 -->|"yes"| S5
  S5 -->|"no"| E6
  S5 -->|"yes"| S6
  S6 --> S7
  S7 --> S8
  S8 -->|"version moved"| S11
  S8 -->|"queue full"| E4
  S8 -->|"over quota"| E3
  S8 -->|"yes"| S9
  S9 --> S10
  S10 -->|"yes"| S11
  S10 -->|"no"| E8
  S11 -->|"yes, repeat"| START
  S11 -->|"no, version"| E2
  S11 -->|"no, other"| E1
  click S1 href "load-the-target-and-decide.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E8 neutral
  class E1,E2,E3,E4,E5,E6,E7 err
  class S1 link
```

Links in the diagram: [Load the target and decide](load-the-target-and-decide.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unavailable` | A retryable unit error, raised at any statement of the unit, still fails after the 3 repeats. | 503 with "The command could not be committed after repeated attempts." | `packages/core/src/write-path/retry-unit.ts:48` |
| E2 | `core.version_mismatch` | A stream's expected version moved at commit, after the 3 repeats. | 412 with "The stream changed since it was read." | [receipts.test.ts](../../packages/testing/test/kernel/receipts.test.ts): "a conflict that outlasts the retries records nothing" |
| E3 | `core.quota_exceeded` | A counter the unit adds to ends above its limit. | 429 with "The quota is exhausted." and the dimension, limit and value in details; no `Retry-After` header. | [commit-tail-quota-cases.ts](../../packages/testing/src/conformance/adapter/commit-tail-quota-cases.ts): "a unit over a limit rolls back its rows, events and counter"; [m2-slice-8-quotas.test.ts](../../packages/testing/test/kernel/m2-slice-8-quotas.test.ts): "over its storage quota: core.quota_exceeded and nothing written, while the other tenant writes" |
| E4 | `core.queue_full` | A queue the unit adds to ends above its smallest cap. | 429 with `Retry-After` 1 and "The queue is full." | [commit-tail-quota-cases.ts](../../packages/testing/src/conformance/adapter/commit-tail-quota-cases.ts): "the next enqueue over the queued cap is core.queue_full with retryAfter 1 and rolls back, and another tenant enqueues" |
| E5 | `core.forbidden` | A post-image of the command's own entity is denied by the item rules. | 403 with the deny rule's reason, else `The caller is not allowed to do "<action>".` | [check-written-items.test.ts](../../packages/core/src/write-path/check-written-items.test.ts): "a deny bound to Y still refuses the write over Y" |
| E6 | `core.reaction_depth` | An inline reaction would run at level 9 or deeper. | 500 with `The reaction "<id>" nests deeper than 8 levels.`; the public audience gets "Internal server error." | [inline-reactions.test.ts](../../packages/testing/test/kernel/inline-reactions.test.ts): "a chain of %i reactions %s" |
| E7 | `core.internal` | A nested command declares serializable inside a unit that is not serializable. | 500 with the refusal message; the public audience gets "Internal server error." | `packages/core/src/pipeline/attempt-command.ts:280-282` |
| E8 | `continues` | The commit succeeds and the afterCommit callbacks have run. | No answer is sent; the call goes on to [Shape and send the answer](shape-and-send-the-answer.md). | [receipts.test.ts](../../packages/testing/test/kernel/receipts.test.ts): "the same command id and input answers the recorded outcome without running again" |

<!-- src: packages/core/src/write-path/retry-unit.ts:43-52, packages/core/src/write-path/is-retryable-unit-error.ts:5-11, packages/data/src/sql/sql-commit-tail.ts:94-128, packages/data/src/sql/stream-version-conflict.ts:5-19, packages/data/src/sql/queue-full.ts:7-13, packages/core/src/quotas/quota-exceeded.ts:17-22, packages/core/src/write-path/check-written-items.ts:122-128, packages/core/src/reactions/dispatch-inline-reactions.ts:62, packages/core/src/reactions/reaction-depth-error.ts:6-11, packages/core/src/pipeline/attempt-command.ts:280-284, packages/core/src/errors/to-wire.ts:17-35, packages/core/src/invoker/map-unknown-error.ts:12-26, packages/core/src/invoker/create-invoker.ts:182-191, packages/transport-http/src/error-response.ts:18-20 -->

## Steps

- **S1** The target loads and the module's `decide` returns its writes or refuses, as the linked page describes. Each refusal is an ending of that module's flow.
- **S2** A new row of an entity that names a principal resolver needs an id minted in the decision, unless an operator runs the command; any other id is `core.request_not_allowed` and nothing is written. Drafts are sealed into events. Rows and events are written and appended, then storage usage is charged: `core.eventBytes`, and `core.rows` for each created row.
- **S3** The item rules check the post-images of the command's own entity. A refused post-image fails the unit with the deny rule's reason.
- **S4** A nested command that declares `serializable` is refused inside a unit that is not serializable.
- **S5** Inline reactions run at depth 1. Before each matching reaction the depth is checked; more than 8 levels is refused.
- **S6** Inline reactions run first, then the decision's effects, then each reaction's effects. A failing reaction fails the unit.
- **S7** The command's output is sealed and its receipt completed in the same unit. A job's receipt change is appended when the receipt was taken over.
- **S8** The commit tail checks in order: each stream's expected version (the version loaded), the queue caps, then the counters against their limits.
- **S9** The unit commits, then the `afterCommit` callbacks run. A callback that throws is logged and not returned to the caller.
- **S10** The database adapter raises `RetryableUnitError` on a serialization failure (40001) or a deadlock (40P01) of any statement; it ends the unit as a whole.
- **S11** A version conflict or a retryable error repeats the whole unit, up to 3 times after the first run; after the last repeat a retryable error ends as unavailable.

<!-- src: packages/core/src/write-path/check-principal-row-ids.ts:13-31, packages/core/src/pipeline/attempt-command.ts:130-159, packages/core/src/pipeline/attempt-command.ts:175-248, packages/core/src/pipeline/attempt-command.ts:249-261, packages/core/src/write-path/check-written-items.ts:77-80, packages/core/src/write-path/check-written-items.ts:122-128, packages/core/src/pipeline/attempt-command.ts:277-299, packages/core/src/write-path/append-events.ts:17-27, packages/core/src/reactions/dispatch-inline-reactions.ts:32-41, packages/core/src/reactions/dispatch-inline-reactions.ts:62, packages/core/src/effects/run-kernel-effects.ts:15-36, packages/core/src/pipeline/attempt-command.ts:301-329, packages/data/src/sql/sql-commit-tail.ts:94-128, packages/data/src/sql/sql-unit.ts:283, packages/core/src/write-path/retry-unit.ts:6-7, packages/core/src/write-path/retry-unit.ts:32-53, packages/core/src/write-path/is-retryable-unit-error.ts:5-11, packages/adapter-postgres/src/run-postgres-session.ts:113-145, packages/core/src/http/status-of-error.ts:21-27, packages/core/src/write-path/is-retryable-unit-error.ts:10, packages/data/src/sql/map-sql-error.ts:42-45, packages/adapter-postgres/src/map-postgres-error.ts:33-36, packages/adapter-postgres/src/run-postgres-session.ts:22 -->

## Settings and limits

- At most `3` repeats of a unit after its first run, so `4` runs in all. A version conflict and a retryable unit error both repeat.
- At most `8` levels of inline reactions; a reaction at level 9 is refused.
- `core.rows` and `core.eventBytes`: quota counters, each against its declared limit; a unit that ends above a limit rolls back.
- Each queue the unit adds to, against its smallest cap; a queue above its cap rolls the unit back with `retryAfter` `1`.

<!-- src: packages/core/src/write-path/retry-unit.ts:6-7, packages/core/src/reactions/max-reaction-depth.ts:2, packages/core/src/quotas/charge-storage.ts:54-67, packages/data/src/sql/sql-commit-tail.ts:114-128, packages/core/src/write-path/retry-unit.ts:43-52 -->

## Where to go next

- [Perform the effects of a decision](perform-the-effects-of-a-decision.md): the inline reactions and each effect.
- [Take the receipt of a command](take-the-receipt-of-a-command.md): the stored answer of the command id.
- [Shape and send the answer](shape-and-send-the-answer.md): the output of the commit becomes the answer.
- [Life of an action call](life-of-an-action-call.md): the whole path of a call, with its common steps.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
