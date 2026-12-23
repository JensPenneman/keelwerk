# Enqueue a command job

<!-- page: template=flow-page/1 head=a1eff492 -->

A decision asks for a command to run after the commit; keelwerk writes its job in the same unit, so the job exists only if the decision commits.

<!-- src: packages/core/src/effects/run-enqueue-effect.ts:19-25, packages/core/src/effects/run-enqueue-effect.ts:54-91 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Perform the effects of a decision](perform-the-effects-of-a-decision.md).

## Diagram

```mermaid
flowchart TD
  START(["A decision returns an enqueue effect"])
  S1{"Names a command, not an erasure?"}
  S2{"Command reachable from this unit?"}
  S3{"Input fits the command schema?"}
  S4{"Chosen command id is acceptable?"}
  S5{"Tenant unit gives no id for a backend command?"}
  S6{"Job input can be sealed?"}
  S7["Write the job row in the unit"]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.validation 422"])
  E5(["E5: core.request_not_allowed 500"])
  E6(["E6: core.request_not_allowed 500"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"no"| E6
  S6 -->|"yes"| S7
  S7 --> E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The action is no command of the app, or it is `core.eraseSubject`. | 500: the effect "is not allowed here", with the reason. The unit rolls back. | [erasure-never-an-effect.test.ts](../../packages/core/src/effects/erasure-never-an-effect.test.ts): "an enqueue effect never names core.eraseSubject" |
| E2 | `core.request_not_allowed` | The command's level cannot be reached from the unit's level, or a system principal would cross scopes. | 500, naming both levels. The unit rolls back. | [check-effect-scope.test.ts](../../packages/core/src/effects/check-effect-scope.test.ts): "a %s unit cannot reach a %s command" |
| E3 | `core.validation` | The input does not fit the command's input schema. | 422 with the issues of the schema. The unit rolls back. | `packages/core/src/effects/validate-effect-input.ts:21-23` |
| E4 | `core.validation` | `commandId` starts with `kernel:`, or is not a UUID of version 4 or 7 or a ULID. | 422 with an issue on `commandId`. The unit rolls back. | `packages/core/src/ids/check-caller-command-id.ts:14-22` |
| E5 | `core.request_not_allowed` | A tenant unit enqueues a backend command and chooses a `commandId`. | 500: the id would name a receipt every tenant of the backend shares. The unit rolls back. | `packages/core/src/effects/run-enqueue-effect.ts:46-51` |
| E6 | `core.request_not_allowed` | A generated create, update or set would store a credential or personal value unsealed in the job, or the command is a module's `config.set`. | 500 naming the action and, for a generated write, the member path, never a value. The unit rolls back. | `packages/core/src/effects/generated-job-refusal.ts:48-81` |
| E7 | `continues` | Every check passes. | This flow sends no answer; the job commits with the unit. | `packages/core/src/effects/run-enqueue-effect.ts:54-91` |

<!-- src: packages/core/src/effects/command-action-of.ts:16-22, packages/core/src/effects/check-effect-scope.ts:24-34, packages/core/src/effects/validate-effect-input.ts:21-23, packages/core/src/ids/check-caller-command-id.ts:14-22, packages/core/src/ids/refuse-reserved-command-id.ts:10-17, packages/core/src/effects/run-enqueue-effect.ts:43-51, packages/core/src/effects/generated-job-refusal.ts:48-81, packages/core/src/effects/erasure-never-an-effect.test.ts:37, packages/core/src/effects/check-effect-scope.test.ts:40 -->

## Steps

- **S1** `core.eraseSubject` is never a target of an effect; an erasure starts only from a request a rule allowed.
- **S2** A command of the unit's own level or an invocation command is run as is. A backend command from a tenant unit stays in the tenant's unit and runs in the tenant's own backend unit when it is due.
- **S3** The input is checked in the unit, with defaults filled, before anything is written.
- **S4** Without `commandId`, the job runs under the kernel command id of the effect's id.
- **S6** The secret members of the input are sealed in the job row, and the personal ones under the data key of the subject they name.
- **S7** The job runs under the principal that enqueued it, resolved again when it runs. `runAt` sets when it is due. A `key` is stored as a digest under the module's id, and the first job with a key stays. A tenant's job for a backend command joins the backend's cross-scope group.

<!-- src: packages/core/src/effects/command-action-of.ts:19-22, packages/core/src/effects/check-effect-scope.ts:29-36, packages/core/src/effects/run-enqueue-effect.ts:44-52, packages/core/src/effects/seal-job-input.ts:30-36, packages/core/src/effects/run-enqueue-effect.ts:54-91, packages/core/src/effects/cross-scope-group.ts:10-12, packages/core/src/effects/enqueue-key.ts:9-11 -->

## Settings and limits

- At most `4` commands of one backend's cross-scope group run at once; the group exists for jobs a tenant leaves for its backend.

<!-- src: packages/core/src/effects/cross-scope-group.ts:10-12 -->

## Where to go next

- [Perform the effects of a decision](perform-the-effects-of-a-decision.md): the step that runs this effect.
- [Set a timer](set-a-timer.md): a keyed job that fires in the scope that set it.
- [Run an invoke effect](run-an-invoke-effect.md): a command that runs in the same unit.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
