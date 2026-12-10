# Start a command

<!-- page: template=flow-page/1 head=a1eff492 -->

A command call passes the command runner, which checks its ids, refreshes the quotas and routes it to the asynchronous or synchronous path.

<!-- src: packages/core/src/write-path/create-command-runner.ts:49-136 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Run and answer an action call](run-and-answer-an-action-call.md).

## Diagram

```mermaid
flowchart TD
  START(["A command call reaches the runner"])
  S1{"Job caller?"}
  S2{"Command id in the kernel form?"}
  S3{"Command id a UUID or ULID?"}
  S4{"Client id valid, if given?"}
  S5["Refresh the quotas"]
  S6{"Async route, and no job?"}
  S7{"Prepared action over a storage limit?"}
  S8["Run the command"]
  E1(["E1: core.command_id_reserved 422"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: continues"])
  E5(["E5: core.quota_exceeded 429"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"yes"| S5
  S1 -->|"no"| S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"yes"| E4
  S6 -->|"no"| S7
  S7 -->|"yes"| E5
  S7 -->|"no"| S8
  S8 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4,E6 neutral
  class E1,E2,E3,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.command_id_reserved` | The command id starts with `kernel:`, the reserved form. | 422: "A command id may not start with "kernel:": that form is reserved for the kernel." | [kernel-command-id.test.ts](../../packages/core/src/ids/kernel-command-id.test.ts): "a caller-chosen id in the form is a validation error with a registered code, anything else passes" |
| E2 | `core.validation` | The command id is no UUID of version 4 or 7 and no ULID. | 422: "A command id is a UUID of version 4 or 7, or a ULID." | none |
| E3 | `core.validation` | The client id is no UUID of version 4 or 7 and no ULID. | 422 with an issue on `clientId`: "A client id is a UUID of version 4 or 7, or a ULID." | none |
| E4 | `continues` | The command runs async, or `either` with `prefer` async, and has no job. | No answer is sent here; [Accept an asynchronous command](accept-an-asynchronous-command.md) sends it. | [receipt-cases.ts](../../packages/testing/src/conformance/transport/receipt-cases.ts): "a command that prefers async answers 202 with its receipt and has not run" |
| E5 | `core.quota_exceeded` | Storage quota is above its limit for a command id with no receipt or effect. | 429 with no `Retry-After`; "The quota is exhausted." with details for the dimension, limit and value. | [admit-prepare.test.ts](../../packages/core/src/quotas/admit-prepare.test.ts): "another module is refused above its limits, in a read-only unit that never waits for a read-write one" |
| E6 | `continues` | The command is not routed to the async path and admission passes. | No answer is sent here; [Take the receipt of a command](take-the-receipt-of-a-command.md) answers. | [receipts.test.ts](../../packages/testing/test/kernel/receipts.test.ts): "the same command id and input answers the recorded outcome without running again" |

<!-- src: packages/core/src/ids/refuse-reserved-command-id.ts:11-18, packages/core/src/ids/check-caller-command-id.ts:14-21, packages/core/src/write-path/create-command-runner.ts:51-60, packages/core/src/write-path/create-command-runner.ts:110-126, packages/core/src/quotas/admit-prepare.ts:88-100, packages/core/src/write-path/create-command-runner.ts:127-129 -->

## Steps

- **S1** A job caller skips both command id checks and the client id check: a job's command id is the receipt's.
- **S2** The command id is checked first, before any receipt is written. An id that starts with `kernel:` is refused.
- **S3** The command id must be a UUID of version 4 or 7, or a ULID; any other form is refused.
- **S4** A given client id must be a UUID of version 4 or 7, or a ULID. Its issue path is `clientId`.
- **S5** The run's quota cache is refreshed before the command is routed.
- **S6** A command with `execution` `async`, or `either` with `prefer` `async`, and no job, goes to the async path. Other commands go on to the admission check.
- **S7** Admission runs for an action with `prepare`. A command id with no receipt or effect is refused above `core.eventBytes`, checked first, or `core.rows`.
- **S8** The command runs. A finished receipt makes admission replay only. A failed run records a failed receipt when it is a recorded failure and no job.

<!-- src: packages/core/src/write-path/create-command-runner.ts:47-136, packages/core/src/ids/check-caller-command-id.ts:14-21, packages/core/src/write-path/is-recorded-failure.ts:8-22, packages/core/src/quotas/admit-prepare.ts:69-99 -->

## Settings and limits

- `core.eventBytes` and `core.rows`: storage quotas; a command id is refused above the declared limit of each.

<!-- src: packages/core/src/quotas/admit-prepare.ts:76-93, packages/core/src/quotas/charge-storage.ts:54-67 -->

## Where to go next

- [Accept an asynchronous command](accept-an-asynchronous-command.md): an async command, or `either` with `prefer` async, and no job.
- [Take the receipt of a command](take-the-receipt-of-a-command.md): every other command, once it has run.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
