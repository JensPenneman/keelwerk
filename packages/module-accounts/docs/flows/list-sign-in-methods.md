# List sign-in methods

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person asks which sign-in methods the login modules offer for a profile; the answer lists each provider's id and label.

<!-- src: packages/module-accounts/src/actions/identities.ts:5-25, packages/module-accounts/src/policies/identities/signed-in.ts:5-8 -->

Reached from: [Accounts module flows](README.md), [@keelwerk/module-accounts](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls accounts.identities"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Input fits the schema?"}
  S4{"Caller is signed in?"}
  S5{"Caller is a person?"}
  S6["Ask each identity provider"]
  S7{"Any provider fills the extension point?"}
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.unauthenticated 401"])
  E4(["E4: core.forbidden 403"])
  E5(["E5: ok 200"])
  E6(["E6: ok 200"])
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
  S7 -->|"no"| E5
  S7 -->|"yes"| E6
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E5,E6 ok
  class E2,E3,E4 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                 | When                                                                           | The caller receives                                                                                                               | Proved by                                                                                          |
| --- | ---------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| E1  | `shared`               | Shared endings of every action call: a common step refuses the call first.     | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                               |
| E2  | `core.validation`      | `profileId` is missing or is not a profile id.                                 | 422 with an issue on `profileId`.                                                                                                 | none                                                                                               |
| E3  | `core.unauthenticated` | The caller is anonymous.                                                       | 401: "Sign in to do this."                                                                                                        | none                                                                                               |
| E4  | `core.forbidden`       | The caller is signed in but is not a person, such as an operator or a service. | 403.                                                                                                                              | none                                                                                               |
| E5  | `ok`                   | No login module fills `identityProviders`.                                     | 200 with `providers` as an empty list.                                                                                            | [alone.test.ts](../../test/alone.test.ts): "identities is empty while no login module is selected" |
| E6  | `ok`                   | One or more providers fill `identityProviders`.                                | 200 with `providers`, one entry with `id` and `label` per provider.                                                               | none                                                                                               |

<!-- src: packages/module-accounts/src/actions/identities.ts:6-9, packages/core/src/invoker/stages/validate.ts:31-36, packages/core/src/invoker/stages/authorize.ts:41-44, packages/core/src/authorization/evaluate-gate.ts:51-53, packages/module-accounts/src/policies/identities/signed-in.ts:5-8, packages/module-accounts/src/actions/identities.ts:17-24, packages/module-accounts/test/alone.test.ts:43 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps pass or end in a shared ending.
- **S3** The input holds `profileId`, the id of an `accounts.profile`.
- **S4** An anonymous caller is refused by the same rule gate as every caller; only when that gate refuses does an anonymous caller get 401 "Sign in to do this." instead of 403.
- **S5** The action admits persons only, and the rule `accounts.identities.signedIn` allows them.
- **S6** For each fill of `identityProviders`, the query reads the provider's `id` and `label` and asks it for the sign-in methods of the profile.
- **S7** With no fill the list is empty. The query does not check that the profile exists.

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/module-accounts/src/actions/identities.ts:6-10, packages/core/src/invoker/stages/authorize.ts:41-44, packages/core/src/authorization/evaluate-gate.ts:51-53, packages/module-accounts/src/policies/identities/signed-in.ts:5-8, packages/module-accounts/src/actions/identities.ts:12-24 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-accounts/src/actions/identities.ts:5-26 -->

## Where to go next

- [Accounts module flows](README.md): every flow of this package.
- [@keelwerk/module-accounts](../../README.md): what the package adds and how to use it.
