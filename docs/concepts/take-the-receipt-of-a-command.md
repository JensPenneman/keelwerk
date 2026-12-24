# Take the receipt of a command

<!-- page: template=flow-page/1 head=a1eff492 -->

A command first inserts its receipt, the stored answer under its command id; a repeat of the id is answered from the receipt or refused.
The submitter reads its receipt at the `Location` of a 202 answer; an anonymous caller that follows it is asked to sign in, with 401 and `core.unauthenticated`.

<!-- src: packages/core/src/pipeline/attempt-command.ts:116-119, packages/core/src/write-path/insert-pending-receipt.ts:33-50, packages/core/src/core-module/policies/command-receipt/submitter.ts:12-25, packages/core/src/invoker/stages/authorize.ts:41-43, packages/testing/src/conformance/transport/receipt-cases.ts:111-132 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Run and answer an action call](run-and-answer-an-action-call.md), [Start a command](start-a-command.md), [Accept an asynchronous command](accept-an-asynchronous-command.md).

## Diagram

```mermaid
flowchart TD
  START(["A command call starts its run"])
  S1["Fix the clock and run prepare"]
  S2["Open the unit, attempt the command"]
  S3{"Receipt of this command id exists?"}
  S4["Insert the pending receipt"]
  S5{"Replay only was asked?"}
  S6{"Same principal and request as stored?"}
  S7{"Receipt pending or accepted, not taken over?"}
  S8{"Anonymous replay of a credential action?"}
  S9{"Receipt stored a failure?"}
  S10{"Shown once, outcome not a row?"}
  E1(["E1: core.command_in_progress 409"])
  E2(["E2: core.command_in_progress 409"])
  E3(["E3: core.idempotency_mismatch 422"])
  E4(["E4: core.idempotency_mismatch 422"])
  E5(["E5: core.conflict 409"])
  E6(["E6: an error code, status as stored"])
  E7(["E7: ok 200"])
  E8(["E8: continues"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| S4
  S3 -->|"yes"| S6
  S4 --> S5
  S5 -->|"yes"| E2
  S5 -->|"no"| E8
  S6 -->|"no"| E3
  S6 -->|"yes"| S7
  S7 -->|"yes"| E1
  S7 -->|"no"| S8
  S8 -->|"yes"| E4
  S8 -->|"no"| S9
  S9 -->|"yes"| E6
  S9 -->|"no"| S10
  S10 -->|"yes"| E5
  S10 -->|"no"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E8 neutral
  class E7 ok
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.command_in_progress` | The receipt of the command id is pending, or accepted and not taken over. | 409, retryable: "A command with this id is still running." | [receipts.test.ts](../../packages/testing/test/kernel/receipts.test.ts): "a receipt that is still pending answers a retryable conflict and runs nothing" |
| E2 | `core.command_in_progress` | A call admitted for replay only finds no receipt at its first write. | 409, retryable: "The receipt of this command expired while it was replayed: send it again." | none |
| E3 | `core.idempotency_mismatch` | The stored principal or fingerprint differs from the call's. | 422: `The command id was used with a different request.` | [receipts.test.ts](../../packages/testing/test/kernel/receipts.test.ts): "the same command id with another input is core.idempotency_mismatch"; [run-command-edges.test.ts](../../packages/testing/test/kernel/run-command-edges.test.ts): "another principal reusing the command id gets core.idempotency_mismatch, not the stored output" |
| E4 | `core.idempotency_mismatch` | An anonymous call replays an action that declares a credential member. | 422, with the message of E3. | [replay-receipt.test.ts](../../packages/core/src/write-path/replay-receipt.test.ts): "a caller is refused, whatever the recorded outcome" |
| E5 | `core.conflict` | A shown-once action replays a stored outcome that is not a row reference. | 409: "Shown once; issue a new token." | none |
| E6 | an error code | The receipt stored a failure. | The status of the stored kind, and the stored message. | [receipts.test.ts](../../packages/testing/test/kernel/receipts.test.ts): "a declared error is recorded and a retry with the same id answers it from the receipt" |
| E7 | `ok` | The receipt is completed and the replay is allowed. | 200 with the stored value; the in-process outcome marks it replayed. | [receipts.test.ts](../../packages/testing/test/kernel/receipts.test.ts): "the same command id and input answers the recorded outcome without running again" |
| E8 | `continues` | No receipt exists, and the call is not replay only. | No answer is sent. The call goes on to [Load the target and decide](load-the-target-and-decide.md). | none |

<!-- src: packages/core/src/write-path/insert-pending-receipt.ts:41-49, packages/core/src/pipeline/attempt-command.ts:120-122, packages/core/src/write-path/receipt-gone.ts:8-14, packages/core/src/write-path/assert-same-request.ts:17-25, packages/core/src/write-path/refuses-anonymous-replay.ts:18-29, packages/core/src/write-path/replay-receipt.ts:37-73, packages/testing/test/kernel/receipts.test.ts:29, packages/testing/test/kernel/receipts.test.ts:82, packages/testing/test/kernel/receipts.test.ts:105, packages/testing/test/kernel/receipts.test.ts:180, packages/testing/test/kernel/run-command-edges.test.ts:116, packages/core/src/write-path/replay-receipt.test.ts:54 -->

## Steps

- **S1** `runCommand` fixes one clock instant for every attempt and runs `prepare` once before the unit opens.
- **S2** The unit runs `attemptCommand`; `retryUnit` repeats it after a retryable error, and a unique violation repeats at once.
- **S3** The first statement of `attemptCommand` inserts the receipt; an existing receipt goes to the checks below.
- **S4** The insert stores a `pending` receipt under the command id, as a row of the unit.
- **S5** A call admitted for replay only, whose receipt is gone, is refused with `core.command_in_progress`, retryable.
- **S6** The stored principal and fingerprint must equal the call's.
- **S7** A `pending` receipt, or an `accepted` one that no job takes over, conflicts. A job takes over an accepted receipt of the same request.
- **S8** Refused when there is no principal, the action declares a credential member, the id is not kernel form, and the run is not a job reading a job receipt.
- **S9** A stored failure is rethrown with its stored kind, code, message, retryable flag and details.
- **S10** A shown-once action replays only a stored row reference. A completed replay returns the stored value, and an entity command re-reads its row.

<!-- src: packages/core/src/pipeline/run-command.ts:45-65, packages/core/src/write-path/retry-unit.ts:32-54, packages/core/src/pipeline/attempt-command.ts:116-122, packages/core/src/write-path/insert-pending-receipt.ts:21-27, packages/core/src/write-path/insert-pending-receipt.ts:33-50, packages/core/src/write-path/receipt-gone.ts:8-14, packages/core/src/write-path/assert-same-request.ts:12-26, packages/core/src/write-path/refuses-anonymous-replay.ts:18-29, packages/core/src/write-path/replay-receipt.ts:37-73 -->

## Settings and limits

- At most `3` repeats of the unit after its first run, so `4` runs in all; per command.
- Wait between repeats: `random() * 2 ** (attempt + 1)` ms, so up to `2`, `4` and `8` ms; per repeat.

<!-- src: packages/core/src/write-path/retry-unit.ts:6-7, packages/core/src/write-path/retry-unit.ts:54 -->

## Where to go next

- [Start a command](start-a-command.md): how a command begins its run.
- [Accept an asynchronous command](accept-an-asynchronous-command.md): the path of asynchronous commands, which answer 202.
- [Load the target and decide](load-the-target-and-decide.md): the next step of the unit after this receipt.
- [Write rows, events and reactions](write-rows-events-and-reactions.md): what the unit writes after the decision.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
