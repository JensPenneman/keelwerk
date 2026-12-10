# Build schedule entries

<!-- page: template=flow-page/1 head=a1eff492 -->

For each schedule a module declares, the registry resolves the command it runs, checks scope and timing, and stores one entry or records a problem.

<!-- src: packages/core/src/registry/build-schedule-entries.ts:39-140 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Build the registry](build-the-registry.md).

## Diagram

```mermaid
flowchart TD
  START(["The registry reads a module schedule"])
  S1{"Invoked part is mounted?"}
  S2{"Command of the schedule's own module?"}
  S3{"Not core.eraseSubject?"}
  S4{"Command reachable at the tick level?"}
  S5{"Not a backend command for each-tenant?"}
  S6{"Every and jitter are valid durations?"}
  S7["Store the schedule entry"]
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: refused at set-up"])
  E6(["E6: refused at set-up"])
  E7(["E7: ok"])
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
  class START neutral
  class E7 ok
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

A problem is recorded in the registry and the schedule gets no entry. The first failing check wins. A problem of severity `error` refuses the app when it is composed.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `refused at set-up` | The schedule's `invoke` names a part that no module mounts. | The problem `unresolvedPartReferences` with the module and the schedule reference: "invokes a part no module mounts". | [build-schedule-entries.test.ts](../../packages/core/src/registry/build-schedule-entries.test.ts): "an unmounted part stays unresolvedPartReferences" |
| E2 | `refused at set-up` | The invoked action is missing, is not a command, or belongs to another module. | The problem `unknownScheduleActions`: the action "is not a command of its own module". | [build-schedule-entries.test.ts](../../packages/core/src/registry/build-schedule-entries.test.ts): "another module's command is unknownScheduleActions" |
| E3 | `refused at set-up` | The schedule invokes `core.eraseSubject`. | The problem `unknownScheduleActions`: an erasure starts only from a request a rule allowed. | [build-schedule-entries.test.ts](../../packages/core/src/registry/build-schedule-entries.test.ts): "a schedule never invokes core.eraseSubject, not even the core own" |
| E4 | `refused at set-up` | The command's scope does not accept the level the schedule ticks at. | The problem `mismatchedScheduleScopes` naming the tick level and the command's level. | [build-schedule-entries.test.ts](../../packages/core/src/registry/build-schedule-entries.test.ts): "a backend schedule of a tenant action is mismatchedScheduleScopes"; [build-schedule-entries.test.ts](../../packages/core/src/registry/build-schedule-entries.test.ts): "a deployment action is mismatchedScheduleScopes for either scope" |
| E5 | `refused at set-up` | An `each-tenant` schedule invokes a command of backend scope. | The problem `mismatchedScheduleScopes`: the command would run once per tenant; use a tenant or invocation command. | [build-schedule-entries.test.ts](../../packages/core/src/registry/build-schedule-entries.test.ts): "an each-tenant schedule of a backend command is mismatchedScheduleScopes" |
| E6 | `refused at set-up` | `every` or `jitter` is no duration, `every` is not above zero, or the jitter is not below `every`. | The problem `invalidScheduleDurations` naming the schedule and the fault. | [build-schedule-entries.test.ts](../../packages/core/src/registry/build-schedule-entries.test.ts): "an unparsable every or jitter, or a jitter not below every, is invalidScheduleDurations" |
| E7 | `ok` | Every check passes. | An entry with `ref`, `module`, `name`, `every`, `invoke` and `scope`; `jitter` and `input` when declared. | none |

<!-- src: packages/core/src/registry/build-schedule-entries.ts:58-71, packages/core/src/registry/build-schedule-entries.ts:72-85, packages/core/src/registry/build-schedule-entries.ts:86-95, packages/core/src/registry/build-schedule-entries.ts:96-107, packages/core/src/registry/build-schedule-entries.ts:108-117, packages/core/src/registry/build-schedule-entries.ts:118-127, packages/core/src/registry/build-schedule-entries.ts:128-137, packages/core/src/registry/build-schedule-entries.test.ts:25, packages/core/src/registry/build-schedule-entries.test.ts:43, packages/core/src/registry/build-schedule-entries.test.ts:49, packages/core/src/registry/build-schedule-entries.test.ts:58, packages/core/src/registry/build-schedule-entries.test.ts:64, packages/core/src/registry/build-schedule-entries.test.ts:73, packages/core/src/registry/build-schedule-entries.test.ts:82 -->

## Steps

- **S1** The `invoke` part is turned into an action reference such as `ticker.recordTick`; a part no module mounts has none.
- **S2** The reference must name a command in the action table that belongs to the schedule's own module.
- **S3** `core.eraseSubject` is never scheduled, not even by the core module.
- **S4** `scope` is `backend` unless declared; `each-tenant` ticks at the tenant level. A tenant command accepts the tenant level, a backend command the backend and tenant levels, a deployment command only the deployment level, an invocation command all three.
- **S5** A backend command under `each-tenant` would run once per tenant as the module's service principal, so it is refused.
- **S6** `every` and `jitter` are durations; `every` is above zero and the jitter is below it.
- **S7** The entry is stored under the key `<module>.<schedule>`.

<!-- src: packages/core/src/registry/build-schedule-entries.ts:54-137, packages/core/src/invoker/stages/accepted-scope-levels.ts:7-14 -->

## Settings and limits

- `every`: a duration above zero, set by the schedule.
- `jitter`: a duration below `every`, optional.

<!-- src: packages/core/src/registry/build-schedule-entries.ts:19-31 -->

## Where to go next

- [Build the registry](build-the-registry.md): the steps around the schedule entries.
- [Compose modules into an app](compose-modules-into-an-app.md): a recorded error refuses the app.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
