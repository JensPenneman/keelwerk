# Change a profile

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller writes a profile row with a generated action (`create`, `update`, `set`, `archive`, `restore`); the module's rules keep the deactivation mark out of reach; a partial unique index on the address (among profiles not archived) keeps the address unique.

<!-- src: packages/module-accounts/src/policies/profile/frozen.ts:5-10, packages/module-accounts/src/policies/profile/mark.ts:6-11, packages/module-accounts/src/policies/profile/operator.ts:5-9, packages/core/src/registry/generated-actions-of.ts:6-26 -->

Reached from: [Accounts module flows](README.md), [@keelwerk/module-accounts](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller writes a profile row"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Rules allow the caller?"}
  S4{"Write leaves deactivatedAt alone?"}
  S5{"Target found and not deactivated?"}
  S6{"Address free of other profiles?"}
  S7["Write the row"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.conflict 409"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 --> E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E5 ok
  class E2,E3,E4 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result           | When                                                                                 | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                               |
| --- | ---------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`         | Shared endings of every action call: a common step refuses the call first.           | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                    |
| E2  | `core.forbidden` | No rule allows the caller, or the write sets `deactivatedAt`.                        | 403: "Only a deactivation marks a profile." when the mark is set.                                                                 | [deactivation.test.ts](../../test/deactivation.test.ts): "create cannot write the mark"; [deactivation.test.ts](../../test/deactivation.test.ts): "update cannot write the mark, and other fields still change"                                                         |
| E3  | `core.not_found` | An `update` or `archive` names a deactivated profile.                                | 404: `accounts.profile <id> does not exist`.                                                                                      | [deactivation.test.ts](../../test/deactivation.test.ts): "a deactivated profile cannot be archived, and nothing of it changes"; [alone.test.ts](../../test/alone.test.ts): "an active profile deactivates once, and the row stays readable but frozen"                  |
| E4  | `core.conflict`  | An address is created or set that another profile already holds, in any letter case. | 409.                                                                                                                              | [alone.test.ts](../../test/alone.test.ts): "the address is unique whatever its case, also between concurrent creations"                                                                                                                                                 |
| E5  | `ok`             | Every check passes.                                                                  | 200 with the written profile row.                                                                                                 | [deactivation.test.ts](../../test/deactivation.test.ts): "update cannot write the mark, and other fields still change"; [deactivation.test.ts](../../test/deactivation.test.ts): "an archived living profile is not found by deactivate, and deactivates once restored" |

<!-- src: packages/module-accounts/src/policies/profile/operator.ts:5-9, packages/module-accounts/src/policies/profile/mark.ts:6-11, packages/module-accounts/src/policies/profile/frozen.ts:5-10, packages/core/src/write-path/load-target.ts:53-70, packages/module-accounts/test/deactivation.test.ts:44, packages/module-accounts/test/deactivation.test.ts:57, packages/module-accounts/test/deactivation.test.ts:31, packages/module-accounts/test/alone.test.ts:112, packages/module-accounts/test/alone.test.ts:178, packages/module-accounts/test/deactivation.test.ts:103 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps pass or end in a shared ending.
- **S3** The rule `accounts.profile.operator` allows an operator on every action of the profile; no shipped rule allows anyone else to write.
- **S4** The rule `accounts.profile.mark` refuses any write that sets `deactivatedAt`, in `create`, `update` and in the created and updated items of `set`. Only `accounts.profile.deactivate` sets it.
- **S5** The rule `accounts.profile.frozen` hides a deactivated profile from `update` and `archive`; `create` has no target. `restore` is not listed in that rule.
- **S6** The address is unique among profiles that are not archived, whatever its letter case; two creations at once give one success and one `core.conflict`.
- **S7** The row is written; other fields of an active profile change as asked.

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/module-accounts/src/policies/profile/operator.ts:5-9, packages/module-accounts/src/policies/profile/mark.ts:6-11, packages/module-accounts/test/deactivation.test.ts:72, packages/module-accounts/src/policies/profile/frozen.ts:5-10, packages/module-accounts/migrations/own/0001-initial.ts:153-163, packages/module-accounts/test/alone.test.ts:112, packages/module-accounts/test/deactivation.test.ts:57 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-accounts/src/policies/profile/frozen.ts:5-10 -->

## Where to go next

- [Deactivate a profile](deactivate-a-profile.md): the only write that sets the mark.
- [Accounts module flows](README.md): every flow of this package.
- [@keelwerk/module-accounts](../../README.md): what the package adds and how to use it.
