# Check the grant of an erasure

<!-- page: template=flow-page/1 head=a1eff492 -->

When an erasure command is accepted, the rules must allow it, and a rule from a module counts only for a subject that module holds a row of.

<!-- src: packages/core/src/subjects/check-erasure-grant.ts:8-44 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Accept an asynchronous command](accept-an-asynchronous-command.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the check that `acceptAsyncCommand` adds for `core.eraseSubject`, before the job is written.

<!-- src: packages/core/src/effects/accept-async-command.ts:20-31, packages/core/src/subjects/check-erasure-grant.ts:8-17 -->

## Diagram

```mermaid
flowchart TD
  START(["An erasure command is accepted"])
  S1["Evaluate the rules for the call"]
  S2{"The gate allows the call?"}
  S3{"A matching rule is from the core or the app?"}
  S4{"A contributing module holds a row of the subject?"}
  E1(["E1: core.forbidden 403"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  E4(["E4: core.forbidden 403"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3 neutral
  class E1,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.forbidden` | The gate does not allow the call. | 403 with the verdict's reason and the matching rules. | none |
| E2 | `continues` | A matching rule belongs to the core or the app. | No answer is sent here; any subject of the tenant may be erased. The job is written. | none |
| E3 | `continues` | Every matching rule is a module's, and one module holds a live row of the subject. | No answer is sent here; the job is written. | none |
| E4 | `core.forbidden` | No contributing module holds a row of the subject in this tenant. | 403: "No rule that allows this erasure comes from a module that holds a row of this subject in this tenant." The unit rolls back. | none |

<!-- src: packages/core/src/subjects/check-erasure-grant.ts:27-33, packages/core/src/subjects/check-erasure-grant.ts:35-38, packages/core/src/subjects/check-erasure-grant.ts:40-42, packages/core/src/subjects/check-erasure-grant.ts:27-32, packages/core/src/subjects/check-erasure-grant.ts:43 -->

## Steps

- **S1** The gate is evaluated over the rules of the call, the action, the principal and the input.
- **S2** A verdict that is not allowed is refused with its own reason.
- **S3** A rule of the core or the app (the operators' rule, a `policies.add` or a `policies.replace` rule) grants the erasure of any subject of the tenant. The first such match ends the check.
- **S4** `ownsSubject` asks whether the module holds a live row of the subject in this tenant. An unknown subject, another tenant's subject and a subject nobody owns all get the same refusal. An erased row never counts.

<!-- src: packages/core/src/subjects/check-erasure-grant.ts:20-26, packages/core/src/subjects/check-erasure-grant.ts:33, packages/core/src/subjects/check-erasure-grant.ts:8-17, packages/core/src/subjects/check-erasure-grant.ts:35-38, packages/core/src/subjects/owns-subject.ts:5-25 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/subjects/check-erasure-grant.ts:18-44 -->

## Where to go next

- [Admit an erasure request](admit-an-erasure-request.md): the check made when the erasure job starts.
- [Accept an asynchronous command](accept-an-asynchronous-command.md): the page that calls this check.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
