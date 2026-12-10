# Transfer ownership

<!-- page: template=flow-page/1 head=a1eff492 -->

The owner gives ownership to another member and becomes an admin; the tenant keeps exactly one owner.

<!-- src: packages/module-members/src/actions/membership/transfer-ownership.ts:5-22, packages/module-members/src/policies/membership/owner-transfers.ts:6-12 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls members.membership.transferOwnership"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Input fits the schema?"}
  S4{"Rule ownerTransfers allows the caller?"}
  S5[["Load the target and decide"]]
  S6{"Target exists?"}
  S7{"Target is the caller's own membership?"}
  S8{"Caller holds the owner membership now?"}
  S9["Make the caller admin and the target owner"]
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: core.not_found 404"])
  E5(["E5: core.validation 422"])
  E6(["E6: core.forbidden 403"])
  E7(["E7: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 -->|"yes"| E5
  S7 -->|"no"| S8
  S8 -->|"no"| E6
  S8 -->|"yes"| S9
  S9 --> E7
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  click S5 href "../../../../docs/concepts/load-the-target-and-decide.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E7 ok
  class E2,E3,E4,E5,E6 err
  class S1,S5 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Load the target and decide](../../../../docs/concepts/load-the-target-and-decide.md).

## Endings

| End | Result            | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                |
| --- | ----------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`          | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                     |
| E2  | `core.validation` | `id` is missing or is not text, or `ifVersion` is not an integer.          | 422 with an issue on the member: "The input of "members.membership.transferOwnership" does not match its schema."                 | none                                                                                                                                                                                                                                                                                     |
| E3  | `core.forbidden`  | The session shows no owner role.                                           | 403.                                                                                                                              | [roles.test.ts](../../test/roles.test.ts): "admins change roles but never to owner; ownership moves only through transferOwnership and the former owner becomes admin"                                                                                                                   |
| E4  | `core.not_found`  | No membership has the id.                                                  | 404: `members.membership <id> does not exist`.                                                                                    | none                                                                                                                                                                                                                                                                                     |
| E5  | `core.validation` | The target is the caller's own membership.                                 | 422: "You already own this tenant."                                                                                               | [roles.test.ts](../../test/roles.test.ts): "admins change roles but never to owner; ownership moves only through transferOwnership and the former owner becomes admin"                                                                                                                   |
| E6  | `core.forbidden`  | The caller's live membership is not the owner's.                           | 403: "Only the owner moves ownership."                                                                                            | [roles.test.ts](../../test/roles.test.ts): "admins change roles but never to owner; ownership moves only through transferOwnership and the former owner becomes admin"                                                                                                                   |
| E7  | `ok`              | Every check passes.                                                        | 200; the target holds `owner` and the former owner holds `admin`.                                                                 | [roles.test.ts](../../test/roles.test.ts): "admins change roles but never to owner; ownership moves only through transferOwnership and the former owner becomes admin"; [owner-index.test.ts](../../test/owner-index.test.ts): "the store refuses a second owner row, whatever wrote it" |

<!-- src: packages/core/src/registry/action-entry-of.ts:58-72, packages/core/src/invoker/stages/validate.ts:31-36, packages/module-members/src/actions/membership/transfer-ownership.ts:10-22, packages/module-members/src/policies/membership/owner-transfers.ts:6-12, packages/module-members/src/entities/membership.ts:16-18, packages/module-members/test/roles.test.ts:74, packages/module-members/test/owner-index.test.ts:50 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The common steps run first; their endings are listed on the linked page.
- **S3** The input check: `id` is text and names the target; `ifVersion` is absent or an integer.
- **S4** The rule `members.membership.ownerTransfers` allows a person whose session shows the `owner` role.
- **S5** The target row loads under the rules of the caller.
- **S6** No membership with the given id is found.
- **S7** The owner cannot give ownership to themselves.
- **S8** The caller's ownership is loaded, not read from the session, so a session that outlives a role change moves nothing.
- **S9** The caller's membership is set to `admin` and the target's to `owner` in one unit; the unique owner index of the store keeps one owner.

<!-- src: packages/module-members/src/actions/membership/transfer-ownership.ts:10-22, packages/module-members/src/policies/membership/owner-transfers.ts:6-12, packages/module-members/src/entities/membership.ts:16-18, packages/core/src/write-path/load-target.ts:53-70, packages/core/src/registry/action-entry-of.ts:58-72 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-members/src/actions/membership/transfer-ownership.ts:10-13 -->

## Where to go next

- [Change a role](change-a-role.md): every other role change.
- [Remove a member](remove-a-member.md): the owner row cannot be removed, so ownership moves first.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
