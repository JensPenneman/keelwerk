# Accounts module flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/module-accounts](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Register a profile"]]
  F2[["List sign-in methods"]]
  F3[["Search profiles"]]
  F4[["Deactivate a profile"]]
  F5[["Change a profile"]]
  F6[["Refuse a deactivated person"]]
  X1[["Life of an action call"]]
  X2[["Resolve the principal of an app call"]]
  X3[["Load the target and decide"]]
  X4[["Revoke keys on deactivation"]]
  X1 --> F1
  X1 --> F2
  X1 --> F3
  X1 --> F4
  X1 --> F5
  F1 --> X1
  F1 --> F4
  F1 --> F5
  F2 --> X1
  F3 --> X1
  F4 --> X1
  F4 --> X3
  F4 --> X4
  F4 --> F6
  F4 --> F5
  F5 --> X1
  F5 --> F4
  X2 --> F6
  F6 --> X2
  F6 --> F4
  click F1 href "register-a-profile.md"
  click F2 href "list-sign-in-methods.md"
  click F3 href "search-profiles.md"
  click F4 href "deactivate-a-profile.md"
  click F5 href "change-a-profile.md"
  click F6 href "refuse-a-deactivated-person.md"
  click X1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click X2 href "../../../../docs/concepts/resolve-the-principal-of-an-app-call.md"
  click X3 href "../../../../docs/concepts/load-the-target-and-decide.md"
  click X4 href "../../../module-api-keys/docs/flows/revoke-keys-on-deactivation.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6 link
  class X1,X2,X3,X4 outside
```

Links in the map: [Register a profile](register-a-profile.md), [List sign-in methods](list-sign-in-methods.md), [Search profiles](search-profiles.md), [Deactivate a profile](deactivate-a-profile.md), [Change a profile](change-a-profile.md), [Refuse a deactivated person](refuse-a-deactivated-person.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md), [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md), [Revoke keys on deactivation](../../../module-api-keys/docs/flows/revoke-keys-on-deactivation.md).

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/invoker/edge/run-principal-enrichers.ts:34-60, packages/module-accounts/src/policies/profile/frozen.ts:5-10, packages/module-api-keys/src/conditional/when-accounts/reactions/revoke-on-deactivation.ts:10-21 -->

## Flows

<!-- table:flows package=module-accounts (written by pnpm docs:tables) -->

| Flow                                                          | Starts when                                  | Endings                     |
| ------------------------------------------------------------- | -------------------------------------------- | --------------------------- |
| [Register a profile](register-a-profile.md)                   | A caller invokes accounts.register           | 5: 1 ok, 3 refused, 1 other |
| [List sign-in methods](list-sign-in-methods.md)               | A person calls accounts.identities           | 6: 2 ok, 3 refused, 1 other |
| [Search profiles](search-profiles.md)                         | A caller invokes accounts.profile.search     | 5: 2 ok, 2 refused, 1 other |
| [Deactivate a profile](deactivate-a-profile.md)               | A caller invokes accounts.profile.deactivate | 5: 1 ok, 3 refused, 1 other |
| [Change a profile](change-a-profile.md)                       | A caller writes a profile row                | 5: 1 ok, 3 refused, 1 other |
| [Refuse a deactivated person](refuse-a-deactivated-person.md) | A request carries a person's credentials     | 3: 2 refused, 1 other       |

<!-- src: packages/module-accounts/src/actions/register.ts:15-33, packages/module-accounts/src/actions/identities.ts:11-25, packages/module-accounts/src/actions/profile/search.ts:9-22, packages/module-accounts/src/actions/profile/deactivate.ts:9-11, packages/module-accounts/src/policies/profile/mark.ts:6-11, packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:20-31 -->

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core
- [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md), Core

Flows of other packages that this package hands over to:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core
- [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md), Core
- [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md), Core
- [Revoke keys on deactivation](../../../module-api-keys/docs/flows/revoke-keys-on-deactivation.md), API keys module

<!-- src: packages/core/src/invoker/stages/resolve-principal.ts:45-62, packages/core/src/invoker/create-invoker.ts:128, packages/core/src/write-path/load-target.ts:53-70 -->
