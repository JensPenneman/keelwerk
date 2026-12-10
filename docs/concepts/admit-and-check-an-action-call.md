# Admit and check an action call

<!-- page: template=flow-page/1 head=a1eff492 -->

The invoker checks the session of a call, finds the action, and applies the kill switches and the restore hold.

<!-- src: packages/core/src/invoker/create-invoker.ts:89-121, packages/core/src/invoker/session-of.ts:9-25 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Read the invoke request](read-the-invoke-request.md).

## Diagram

```mermaid
flowchart TD
  START(["The call has an opened session"])
  S1{"Session made by this invoker?"}
  S2{"Internal command for a non-job caller?"}
  S3{"Known action at the session's version?"}
  S4{"Scope accepted at the session's level?"}
  S5{"Kill switch closed at admit?"}
  S6{"Tenant held by a restore?"}
  E1(["E1: core.internal 500"])
  E2(["E2: core.not_implemented 501"])
  E3(["E3: core.not_implemented 501"])
  E4(["E4: core.forbidden 403"])
  E5(["E5: core.feature_suspended 503"])
  E6(["E6: core.unavailable 503"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"yes"| E5
  S5 -->|"no"| S6
  S6 -->|"yes"| E6
  S6 -->|"no"| E7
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
| E1 | `core.internal` | The session given to the invoker was not made by this invoker. | 500, with the message "The session was not created by this invoker." | none |
| E2 | `core.not_implemented` | The ref is an internal command and the caller is not a worker job. | 501, with the message `"<ref>" is not an action of this app.` | [create-invoker-internal.test.ts](../../packages/core/src/invoker/create-invoker-internal.test.ts): "an internal command is found only by a worker job" |
| E3 | `core.not_implemented` | The ref is unknown at this version, or was renamed away at an older one. | 501, with the message `"<ref>" is not an action of this app.` | [create-invoker.test.ts](../../packages/core/src/invoker/create-invoker.test.ts): "locate comes before validate"; [version-changes.test.ts](../../packages/testing/test/kernel/version-changes.test.ts): "an older action ref answers at the older version only" |
| E4 | `core.forbidden` | The action's scope level is not accepted at the session's level. | 403, with the message `"<ref>" runs at the <scope> level, not at <level>.` | none |
| E5 | `core.feature_suspended` | A kill-switch gate of stage admit is closed. | 503, with the message `"<ref>" is suspended.` | [flags.test.ts](../../packages/testing/test/kernel/flags.test.ts): "a kill-switch gate answers unavailable core.feature_suspended at admit" |
| E6 | `core.unavailable` | The tenant of a tenant-scope call is held by a restore. | 503, with `retryAfter` and the message "This tenant is being restored: an erasure is run again before it is served." | [request-rate.test.ts](../../packages/testing/test/kernel/request-rate.test.ts): "a tenant held by a restore is refused before the rate"; [create-restore-hold.test.ts](../../packages/core/src/control/create-restore-hold.test.ts): "a held tenant is refused with core.unavailable and the ledger is asked for that tenant" |
| E7 | `continues` | Every check of this page passes. | No answer is sent; the call goes on to [Apply the quotas and admission rules](apply-the-quotas-and-admission-rules.md). | none |

<!-- src: packages/core/src/invoker/session-of.ts:15-23, packages/core/src/invoker/stages/unknown-action.ts:4-9, packages/core/src/invoker/stages/locate-visible.ts:20-23, packages/core/src/invoker/stages/locate.ts:22-33, packages/core/src/flags/closed-gate-refusal.ts:22-27, packages/core/src/control/create-restore-hold.ts:71, packages/core/src/control/restore-hold-refusal.ts:11-19 -->

## Steps

- **S1** Only a session this invoker made is reused; any other session ends the call with E1.
- **S2** An internal command is found only by a worker job; `locateVisible` refuses it for any other caller before it looks up the ref.
- **S3** Locate runs inside the invoker, after the session opens. It maps the ref through the version translation; a ref renamed away at an older version is not found.
- **S4** Tenant actions need a tenant session; backend actions take backend or tenant; deployment actions need deployment; invocation actions take tenant, backend or deployment.
- **S5** The flag snapshot is built before admission. A closed kill-switch gate of stage admit refuses the call.
- **S6** API usage is counted first; it never refuses. A tenant-scope call of a held tenant is refused. Rate and rules follow on the next page.

<!-- src: packages/core/src/invoker/create-invoker.ts:89-95, packages/core/src/invoker/create-invoker.ts:107-121, packages/core/src/invoker/stages/locate-visible.ts:20-22, packages/core/src/invoker/stages/locate.ts:22-33, packages/core/src/invoker/stages/accepted-scope-levels.ts:4-12, packages/core/src/invoker/stages/admission-checks.ts:12-17, packages/core/src/flags/check-kill-switches.ts:9-12, packages/core/src/api-versions/count-api-usage.ts:7-31, packages/core/src/control/check-restore-hold.ts:9-12 -->

## Settings and limits

- A held tenant's refusal tells the caller to wait `1` second before it retries; a fixed value, not a setting.

<!-- src: packages/core/src/invoker/stages/admission-checks.ts:12-17, packages/core/src/control/restore-hold-refusal.ts:4, packages/core/src/control/restore-hold-refusal.ts:17 -->

## Where to go next

- [Apply the quotas and admission rules](apply-the-quotas-and-admission-rules.md): the request rate, the admission slot and the admission rules.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
