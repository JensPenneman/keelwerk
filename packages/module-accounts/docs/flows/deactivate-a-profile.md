# Deactivate a profile

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator deactivates a profile; the profile row stays readable, is marked with the time, and is frozen.

<!-- src: packages/module-accounts/src/actions/profile/deactivate.ts:5-12, packages/module-accounts/src/entities/profile.ts:16-17, packages/module-accounts/src/policies/profile/frozen.ts:5-10 -->

Reached from: [Accounts module flows](README.md), [@keelwerk/module-accounts](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller invokes accounts.profile.deactivate"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Input fits the schema?"}
  S4{"Rules allow the caller?"}
  S5{"Profile found and not deactivated?"}
  S6[["Load the target and decide"]]
  S7["Record the deactivation with the time"]
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: core.not_found 404"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 --> S7
  S7 --> E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click S6 href "../../../../docs/concepts/load-the-target-and-decide.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E5 ok
  class E2,E3,E4 err
  class S1,S6 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md).

## Endings

| End | Result            | When                                                                                                                                           | The caller receives                                                                                                                                                                                                                                              | Proved by                                                                                                                                                                                                                                                               |
| --- | ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`          | Shared endings of every action call: a common step refuses the call first, or the kernel refuses an `ifVersion` that is not the row's version. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them; 412 for a version mismatch, as [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md) lists it. | none                                                                                                                                                                                                                                                                    |
| E2  | `core.validation` | `reason` is given and is not a string, or `id` is missing.                                                                                     | 422 with an issue on the field.                                                                                                                                                                                                                                  | none                                                                                                                                                                                                                                                                    |
| E3  | `core.forbidden`  | No rule allows the caller; only an operator is allowed.                                                                                        | 403.                                                                                                                                                                                                                                                             | none                                                                                                                                                                                                                                                                    |
| E4  | `core.not_found`  | The profile is already deactivated, is archived, or no profile has the id.                                                                     | 404: `accounts.profile <id> does not exist`.                                                                                                                                                                                                                     | [alone.test.ts](../../test/alone.test.ts): "an active profile deactivates once, and the row stays readable but frozen"; [deactivation.test.ts](../../test/deactivation.test.ts): "an archived living profile is not found by deactivate, and deactivates once restored" |
| E5  | `ok`              | The caller is an operator and the profile is active.                                                                                           | 200 with the profile row, `deactivatedAt` set.                                                                                                                                                                                                                   | [deactivation.test.ts](../../test/deactivation.test.ts): "deactivate still writes the mark"; [alone.test.ts](../../test/alone.test.ts): "an active profile deactivates once, and the row stays readable but frozen"                                                     |

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/module-accounts/src/actions/profile/deactivate.ts:6, packages/core/src/invoker/stages/validate.ts:31-36, packages/module-accounts/src/policies/profile/operator.ts:5-9, packages/module-accounts/src/policies/profile/frozen.ts:5-10, packages/core/src/write-path/load-target.ts:53-70, packages/module-accounts/src/actions/profile/deactivate.ts:9-11, packages/module-accounts/test/alone.test.ts:178, packages/module-accounts/test/deactivation.test.ts:96, packages/module-accounts/test/deactivation.test.ts:103 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps pass or end in a shared ending.
- **S3** The input holds the target `id`, an optional `ifVersion` and an optional `reason` string.
- **S4** The rule `accounts.profile.operator` allows an operator, so a caller who is not an operator is refused.
- **S5** The rule `accounts.profile.frozen` hides a profile whose `deactivatedAt` is set; an archived profile is not found either. A restored profile deactivates again.
- **S6** The row loads and `ifVersion`, when given, must equal its `version`; the kernel refuses a mismatch, as the linked page lists.
- **S7** The command emits the event `accounts.profile.deactivated` with `at` set to now and the reason, which sets `deactivatedAt`. Only this event writes the field; the row does not keep the reason.

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/module-accounts/src/actions/profile/deactivate.ts:5-12, packages/module-accounts/src/policies/profile/operator.ts:5-9, packages/module-accounts/src/policies/profile/frozen.ts:5-10, packages/core/src/write-path/load-target.ts:53-70, packages/module-accounts/src/entities/profile.ts:16-17, packages/module-accounts/src/policies/profile/mark.ts:6-11, packages/module-accounts/test/deactivation.test.ts:103 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-accounts/src/actions/profile/deactivate.ts:5-12 -->

## Where to go next

- [Revoke keys on deactivation](../../../module-api-keys/docs/flows/revoke-keys-on-deactivation.md): the API keys of the person end, when that module is in the app.
- [Refuse a deactivated person](refuse-a-deactivated-person.md): the person's credentials stop working.
- [Change a profile](change-a-profile.md): later writes to the frozen profile.
- [Accounts module flows](README.md): every flow of this package.
- [@keelwerk/module-accounts](../../README.md): what the package adds and how to use it.
