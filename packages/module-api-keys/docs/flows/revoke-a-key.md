# Revoke a key

<!-- page: template=flow-page/1 head=a1eff492 -->

The owner of a key or an operator revokes it; requests, queued commands, enqueue effects and open streams under that key then stop.

<!-- src: packages/module-api-keys/src/actions/key/revoke.ts:5-16, packages/module-api-keys/src/policies/key/own.ts:5-11, packages/module-api-keys/src/policies/key/operator.ts:10-15, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:43-63, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:94-102 -->

Reached from: [API keys module flows](README.md), [@keelwerk/module-api-keys](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller invokes api-keys.key.revoke"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Is the caller a read-only key?"}
  S4{"Is the caller an operator?"}
  S5{"Is the caller the key's owner?"}
  S6{"Is the key found and unrevoked?"}
  S7[["Load the target and decide"]]
  S8["Set revokedAt on the key row"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.not_found 404"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| S6
  S4 -->|"no"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 --> S8
  S8 --> E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click S7 href "../../../../docs/concepts/load-the-target-and-decide.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E5 ok
  class E2,E3,E4 err
  class S1,S7 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md).

## Endings

| End | Result           | When                                                                                                                                           | The caller receives                                                                                                                                                                                                                                              | Proved by                                                                                                                                                                                                                    |
| --- | ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`         | Shared endings of every action call: a common step refuses the call first, or the kernel refuses an `ifVersion` that is not the row's version. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them; 412 for a version mismatch, as [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md) lists it. | none                                                                                                                                                                                                                         |
| E2  | `core.forbidden` | The caller is a read-only key, one without the write scope.                                                                                    | 403: "This API key has the read scope only."                                                                                                                                                                                                                     | [alone.test.ts](../../test/alone.test.ts): "a read-scoped key reads in every module and is denied every command with the rule's reason"                                                                                      |
| E3  | `core.not_found` | The caller is a person who does not own the key.                                                                                               | 404: `api-keys.key <id> does not exist`.                                                                                                                                                                                                                         | [with-auth.test.ts](../../test/with-auth.test.ts): "with a deny bound to REST the owner lists, gets and revokes their keys over invoke"                                                                                      |
| E4  | `core.not_found` | The key is already revoked, or no key has the id.                                                                                              | 404: `api-keys.key <id> does not exist`; the reason of that rule is not shown.                                                                                                                                                                                   | [alone.test.ts](../../test/alone.test.ts): "revoking a revoked key answers not_found: the deny rule hides the row from the command"                                                                                          |
| E5  | `ok`             | The caller owns the key or is an operator, and the key is unrevoked.                                                                           | 200 with the key row as the owner's read shows it; for an operator, `{ entity, id, version }`.                                                                                                                                                                   | [alone.test.ts](../../test/alone.test.ts): "revoke and query follow the key's scopes: a write key revokes its own key"; [deactivation.test.ts](../../test/deactivation.test.ts): "an operator revokes a key, and reads none" |

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/invoker/stages/validate.ts:26-36, packages/core/src/authorization/evaluate-gate.ts:100-113, packages/core/src/invoker/stages/authorize.ts:41-44, packages/module-api-keys/src/policies/read-only-key.ts:6-10, packages/core/src/write-path/load-target.ts:53-70, packages/module-api-keys/src/policies/key/already-revoked.ts:6-14, packages/module-api-keys/src/policies/key/operator.ts:10-15, packages/module-api-keys/src/policies/key/own.ts:5-11, packages/module-api-keys/src/actions/key/revoke.ts:14-16, packages/core/src/write-path/load-target.ts:63-70, packages/module-api-keys/test/alone.test.ts:51-72, packages/module-api-keys/test/alone.test.ts:111, packages/module-api-keys/test/alone.test.ts:233, packages/module-api-keys/test/deactivation.test.ts:177, packages/module-api-keys/test/with-auth.test.ts:144, packages/core/src/registry/action-entry-of.ts:138-152, packages/core/src/invoker/stages/shape.ts:216-233 -->

## Steps

- **S1** The call is admitted, its input is checked (`id` is a string; `ifVersion`, when given, is an integer), then the rules run.
- **S2** The input is checked before the caller's rights. An anonymous caller gets 401 "Sign in to do this."; a principal that no allow covers gets 403.
- **S3** The rule `api-keys.readOnlyKey` refuses a key without the `write` scope for every command, so no row is loaded.
- **S4** The rule `api-keys.key.operator` allows an operator to revoke any key; an operator reads no keys.
- **S5** The rule `api-keys.key.own` limits a person to the keys whose `subject` is their own; other keys are not found. The module's own service principal reaches every key.
- **S6** The rule `api-keys.key.alreadyRevoked` hides a key whose `revokedAt` is set, so a revoked key is not found. No row with the id is found either.
- **S7** The row loads and `ifVersion`, when given, must equal its `version`; the kernel refuses a mismatch, as the linked page lists.
- **S8** Requests with the key are refused. Queued commands, enqueue effects and open streams end at their next re-check; timers and reactions its commands set still complete.

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/registry/action-entry-of.ts:58-72, packages/core/src/invoker/stages/validate.ts:26-36, packages/core/src/authorization/evaluate-gate.ts:100-113, packages/core/src/invoker/stages/authorize.ts:41-44, packages/module-api-keys/src/policies/read-only-key.ts:6-10, packages/module-api-keys/src/lib/is-read-only-key.ts:6-8, packages/module-api-keys/src/policies/key/operator.ts:5-15, packages/module-api-keys/src/policies/key/own.ts:5-11, packages/core/src/write-path/load-target.ts:53-70, packages/module-api-keys/src/policies/key/already-revoked.ts:6-14, packages/module-api-keys/src/actions/key/revoke.ts:5-16, packages/module-api-keys/test/deactivation-final.test.ts:152, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:43-63, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:94-102, packages/core/src/authorization/own-module-rules.ts:12-22, packages/core/src/authorization/effective-rules.ts:25, packages/core/src/principals/service-principal.ts:8 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-api-keys/src/actions/key/revoke.ts:12-17 -->

## Where to go next

- [Re-check a stored key](re-check-a-stored-key.md): a stored reference to a revoked key is refused.
- [Use a read-only key](use-a-read-only-key.md): the rule that refuses a key without the write scope.
- [API keys module flows](README.md): every flow of this package.
- [@keelwerk/module-api-keys](../../README.md): what the package adds and how to use it.
