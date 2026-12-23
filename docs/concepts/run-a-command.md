# Run a command

<!-- page: template=flow-page/1 head=a1eff492 -->

The command runner refuses writes it may not make, derives the receipt digests, runs `prepare` once, then opens the unit that records and runs the command.

<!-- src: packages/core/src/pipeline/run-command.ts:26-111, packages/core/src/write-path/command-digests.ts:76-111, packages/core/src/pipeline/run-prepare.ts:20-80 -->

Reached from: [Start a command](start-a-command.md), [Take and run a job batch](take-and-run-a-job-batch.md).

A command is an action that changes data. `prepare` is an optional step that reads and performs inline effects before the unit opens. A digest is a keyed hash of the call.

## Diagram

```mermaid
flowchart TD
  START(["A command reaches runCommand"])
  S1{"Action is a command?"}
  S2{"Write only the control path makes?"}
  S3{"Change of backend, app or placement?"}
  S4{"Change of settings or API pin?"}
  S5{"Async action with no job?"}
  S6["Fix one clock, derive scope keys"]
  S7["Compute the two digests"]
  S8{"Action has prepare?"}
  S9[["Perform an effect in prepare"]]
  S10["Open the unit, attempt the command"]
  S11[["Take the receipt of a command"]]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.not_implemented 501"])
  E4(["E4: core.validation 422"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 --> S7
  S7 --> S8
  S8 -->|"yes"| S9
  S8 -->|"no"| S10
  S9 --> S10
  S10 --> S11
  S11 --> E5
  click S9 href "perform-an-effect-in-prepare.md"
  click S11 href "take-the-receipt-of-a-command.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
  class S9,S11 link
```

Links in the diagram: [Perform an effect in prepare](perform-an-effect-in-prepare.md), [Take the receipt of a command](take-the-receipt-of-a-command.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The action is not a command. | 500 with details naming the request and the reason `not a command`. | none |
| E2 | `core.forbidden` | A `core.tenant.create` or `core.backend.create` runs outside the control path, or `core.quota.set` or a `config.set` runs unchecked or nested. | 403, naming `Runtime.createTenant`, `Runtime.createBackend`, the operator socket, or for a `config.set` the store before the notice. | [refuse-generated-write.test.ts](../../packages/core/src/write-path/refuse-generated-write.test.ts): "refuses %s outside the control path, even for the runtime operator"; [refuse-generated-write.test.ts](../../packages/core/src/write-path/refuse-generated-write.test.ts): "refuses a nested core.quota.set whatever its marks say" |
| E3 | `core.not_implemented` | A write changes the backend, app or placement of a tenant, or an async action runs without a job. | 501 with a message naming the action. | [refuse-generated-write.test.ts](../../packages/core/src/write-path/refuse-generated-write.test.ts): "refuses a placement change and a pin on a nested attempt, before any unit work"; [run-command-edges.test.ts](../../packages/testing/test/kernel/run-command-edges.test.ts): "an async command is not_implemented and stores no receipt" |
| E4 | `core.validation` | A write sets the configuration of a backend or an API version pin by a generated write. | 422 with a message naming the action and the way to change it. | [refuse-generated-write.test.ts](../../packages/core/src/write-path/refuse-generated-write.test.ts): "refuses a placement change and a pin on a nested attempt, before any unit work" |
| E5 | `continues` | The checks pass, `prepare` has run and the unit has opened. | No answer is sent here; [Take the receipt of a command](take-the-receipt-of-a-command.md) goes on. | [run-command-prepare.test.ts](../../packages/testing/test/kernel/run-command-prepare.test.ts): "runs once outside the unit and its value reaches decide as ctx.prepared, also across retries" |

<!-- src: packages/core/src/pipeline/run-command.ts:38-65, packages/core/src/write-path/refuse-generated-write.ts:17-55, packages/core/src/write-path/refused-config-change.ts:11-21, packages/core/src/pipeline/run-command.ts:66-111, packages/core/src/write-path/refuse-generated-write.test.ts:26, packages/core/src/write-path/refuse-generated-write.test.ts:82, packages/core/src/write-path/refuse-generated-write.test.ts:105, packages/core/src/write-path/refuse-generated-write.test.ts:149, packages/core/src/write-path/refuse-generated-write.test.ts:158, packages/testing/test/kernel/run-command-edges.test.ts:31, packages/testing/test/kernel/run-command-prepare.test.ts:14 -->

## Steps

- **S1** `runCommand` runs the command path only. The action's kind is read from the registry.
- **S2** The create commands of `core.tenant` and `core.backend` run through the control path. `core.quota.set` runs only as a checked top-level command of an operator, a `config.set` only top-level, after its store.
- **S3** A generated write of `core.tenant` or `core.backend` that names a backend, an app or a placement is refused: such a move does not run.
- **S4** A generated `update` or `set` of `core.backend` that names `config`, and a write of an API version pin, are refused with a validation error.
- **S5** An action with `execution` `async` runs here only for a job. An outside caller reaches the async path first.
- **S6** One instant, taken when execution begins, is the clock of every attempt. An aborted signal throws its reason. Scope secrets are derived before the unit opens.
- **S7** `commandDigests` gives the receipt fingerprint `kwf1.`, which keeps personal members, and the decision base `kwb1.`, which withholds them. Both are HMAC-SHA-256 under the scope's fingerprint key.
- **S8** Only an action with a `prepare` function has this phase. Otherwise the run goes straight to the unit.
- **S9** `runPrepare` runs `prepare` once, each load in its own read-only unit and each `perform` outside any unit. Its reads, answers and effect ids join the decision record.
- **S10** `retryUnit` runs the unit again, at most 3 times, on a version conflict, a serialisation failure or a deadlock. A generated `set` with `ifInState` opens at `serializable`.
- **S11** The unit's first statement inserts the receipt under the command id; a repeat of the id is answered or refused from it.

<!-- src: packages/core/src/pipeline/run-command.ts:26-48, packages/core/src/write-path/refuse-generated-write.ts:17-55, packages/core/src/pipeline/run-command.ts:49-111, packages/core/src/write-path/command-digests.ts:42-111, packages/core/src/pipeline/run-prepare.ts:20-80, packages/core/src/write-path/retry-unit.ts:6-7, packages/core/src/write-path/retry-unit.ts:32-54, packages/core/src/write-path/unit-isolation-of.ts:15-20 -->

## Settings and limits

- The unit repeats at most `3` times after its first run, so `4` runs in all.
- Each digest is `kwf1.` or `kwb1.` followed by `64` hex characters.
- An action's `idempotencyWindowMs` sets how long its receipt answers a repeat; the default is `24` hours.

<!-- src: packages/core/src/write-path/retry-unit.ts:6-7, packages/core/src/write-path/command-digests.ts:56-62, packages/core/src/write-path/default-receipt-window-ms.ts:2, packages/core/src/write-path/receipt-window-ms.ts:16-26 -->

## Where to go next

- [Perform an effect in prepare](perform-an-effect-in-prepare.md): an inline effect asked by `prepare`.
- [Take the receipt of a command](take-the-receipt-of-a-command.md): the receipt and its replay.
- [Check and stage written items](check-and-stage-written-items.md): the drafts a decision returns.
- [Start a command](start-a-command.md): how a call reaches the runner.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
