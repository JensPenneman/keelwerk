# API keys module flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/module-api-keys](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Create a key"]]
  F2[["Present a key"]]
  F3[["Re-check a stored key"]]
  F4[["Revoke a key"]]
  F5[["Revoke keys on deactivation"]]
  F6[["Record last use and re-pin"]]
  F7[["Use a read-only key"]]
  F8[["List and read keys"]]
  X1[["Life of an action call"]]
  X2[["Resolve the principal of an app call"]]
  X3[["Load the target and decide"]]
  X4[["Read a page with a generated query"]]
  X5[["Read rows by id with a generated get"]]
  X1 --> F1
  X1 --> F4
  X1 --> F7
  X1 --> F8
  X2 --> F2
  X2 --> F3
  F1 --> X1
  F1 --> F2
  F1 --> F4
  F1 --> F7
  F2 --> X2
  F2 --> F3
  F2 --> F6
  F2 --> F7
  F3 --> F2
  F3 --> F4
  F4 --> X1
  F4 --> X3
  F4 --> F3
  F4 --> F7
  F5 --> F2
  F5 --> F3
  F5 --> F4
  F6 --> X1
  F6 --> F2
  F7 --> X1
  F7 --> F1
  F7 --> F2
  F7 --> F4
  F8 --> X1
  F8 --> F1
  F8 --> X4
  F8 --> F4
  F8 --> X5
  click F1 href "create-a-key.md"
  click F2 href "present-a-key.md"
  click F3 href "re-check-a-stored-key.md"
  click F4 href "revoke-a-key.md"
  click F5 href "revoke-keys-on-deactivation.md"
  click F6 href "record-last-use-and-re-pin.md"
  click F7 href "use-a-read-only-key.md"
  click F8 href "list-and-read-keys.md"
  click X1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click X2 href "../../../../docs/concepts/resolve-the-principal-of-an-app-call.md"
  click X3 href "../../../../docs/concepts/load-the-target-and-decide.md"
  click X4 href "../../../../docs/concepts/read-a-page-with-a-generated-query.md"
  click X5 href "../../../../docs/concepts/read-rows-by-id-with-a-generated-get.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8 link
  class X1,X2,X3,X4,X5 outside
```

Links in the map: [Create a key](create-a-key.md), [Present a key](present-a-key.md), [Re-check a stored key](re-check-a-stored-key.md), [Revoke a key](revoke-a-key.md), [Revoke keys on deactivation](revoke-keys-on-deactivation.md), [Record last use and re-pin](record-last-use-and-re-pin.md), [Use a read-only key](use-a-read-only-key.md), [List and read keys](list-and-read-keys.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md), [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md), [Read a page with a generated query](../../../../docs/concepts/read-a-page-with-a-generated-query.md), [Read rows by id with a generated get](../../../../docs/concepts/read-rows-by-id-with-a-generated-get.md).

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/invoker/stages/resolve-principal.ts:45-62, packages/core/src/worker/resolve-principal-ref.ts:97, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:66-86, packages/module-api-keys/src/policies/read-only-key.ts:6-10 -->

## Flows

<!-- table:flows package=module-api-keys (written by pnpm docs:tables) -->

| Flow                                                          | Starts when                                           | Endings                     |
| ------------------------------------------------------------- | ----------------------------------------------------- | --------------------------- |
| [Create a key](create-a-key.md)                               | A person calls api-keys.create                        | 8: 1 ok, 6 refused, 1 other |
| [Present a key](present-a-key.md)                             | A request carries an API key                          | 6: 3 refused, 3 other       |
| [Re-check a stored key](re-check-a-stored-key.md)             | A job, ticket or stream check                         | 7: 1 ok, 4 refused, 2 other |
| [Revoke a key](revoke-a-key.md)                               | A caller invokes api-keys.key.revoke                  | 5: 1 ok, 3 refused, 1 other |
| [Revoke keys on deactivation](revoke-keys-on-deactivation.md) | A profile is deactivated                              | 4: 1 ok, 3 other            |
| [Record last use and re-pin](record-last-use-and-re-pin.md)   | A caller runs a timer command                         | 6: 2 ok, 1 refused, 3 other |
| [Use a read-only key](use-a-read-only-key.md)                 | A read-only key makes a call                          | 5: 3 ok, 1 refused, 1 other |
| [List and read keys](list-and-read-keys.md)                   | A person calls api-keys.key.query or api-keys.key.get | 6: 4 ok, 1 refused, 1 other |

<!-- src: packages/module-api-keys/src/actions/create.ts:22-78, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:43-93, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:94-114, packages/module-api-keys/src/actions/key/revoke.ts:12-17, packages/module-api-keys/src/actions/revoke-subject.ts:16-35, packages/module-api-keys/src/actions/record-use.ts:15-27, packages/module-api-keys/src/actions/repin-key.ts:17-21, packages/module-api-keys/src/policies/read-only-key.ts:6-10, packages/module-api-keys/src/policies/key/own.ts:5-11, packages/core/src/invoker/create-invoker.ts:121-128 -->

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core
- [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md), Core

Flows of other packages that this package hands over to:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core
- [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md), Core
- [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md), Core
- [Read a page with a generated query](../../../../docs/concepts/read-a-page-with-a-generated-query.md), Core
- [Read rows by id with a generated get](../../../../docs/concepts/read-rows-by-id-with-a-generated-get.md), Core

<!-- src: packages/core/src/invoker/stages/resolve-principal.ts:45-62, packages/core/src/invoker/create-invoker.ts:128, packages/core/src/worker/resolve-principal-ref.ts:97 -->
