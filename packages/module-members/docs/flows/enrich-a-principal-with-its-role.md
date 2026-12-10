# Enrich a principal with its role

<!-- page: template=flow-page/1 head=a1eff492 -->

When a session opens or is revalidated, the module gives a person of a tenant the role and membership of their live membership.

<!-- src: packages/module-members/src/contributions/to-core/fills/principal-enrichers.ts:6-31, packages/core/src/invoker/edge/run-principal-enrichers.ts:19-51 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md), [Accept an invitation](accept-an-invitation.md), [Change a role](change-a-role.md).

## Diagram

```mermaid
flowchart TD
  START(["A session opens or revalidates"])
  S1{"Principal is a person in a tenant?"}
  S2["Load the live membership of the person"]
  S3{"A membership is found?"}
  S4["Return the role and the membership"]
  E1(["E1: nothing to do"])
  E2(["E2: nothing to do"])
  E3(["E3: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2 neutral
  class E3 ok
```

## Endings

| End | Result          | When                                                                                                                 | The caller receives                                                                                              | Proved by                                                                                                                                          |
| --- | --------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The principal is not a person, or the person is signed in at backend or deployment scope, where no membership lives. | No HTTP answer; the principal gains no role and no membership.                                                   | [roles.test.ts](../../test/roles.test.ts): "a signed-in user at backend scope opens a session without a membership"                                |
| E2  | `nothing to do` | No live membership holds the person as its `subject`.                                                                | No HTTP answer; the principal gains no role and no membership.                                                   | [roles.test.ts](../../test/roles.test.ts): "the enricher adds the role and the membership, and a role change is observed at the next revalidation" |
| E3  | `done`          | The person holds a live membership in the tenant.                                                                    | No HTTP answer; the principal gains `roles` with the role and `memberships` with one `members.membership` entry. | [roles.test.ts](../../test/roles.test.ts): "the enricher adds the role and the membership, and a role change is observed at the next revalidation" |

<!-- src: packages/module-members/src/contributions/to-core/fills/principal-enrichers.ts:17-28, packages/module-members/test/roles.test.ts:57, packages/module-members/test/roles.test.ts:22 -->

## Steps

- **S1** The fill `members.roles` returns nothing for a principal that is not a person, or that has no tenant. The core calls enrichers for persons and services only.
- **S2** The membership row is read by the person's `subject`, inside the person's tenant.
- **S3** A person with no membership gets neither role nor membership.
- **S4** The answer holds `roles` with the one role and `memberships` with one `members.membership` entry. The next revalidation reads the row again, so a role change shows there.

<!-- src: packages/module-members/src/contributions/to-core/fills/principal-enrichers.ts:17-28, packages/module-members/src/lib/membership-kind.ts:2, packages/core/src/invoker/edge/run-principal-enrichers.ts:31, packages/core/src/invoker/edge/keep-own-memberships.ts:29-35, packages/core/src/invoker/stages/resolve-principal.ts:117, packages/module-members/test/roles.test.ts:22 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-members/src/contributions/to-core/fills/principal-enrichers.ts:11-31 -->

## Where to go next

- [Change a role](change-a-role.md): the new role shows at the next revalidation.
- [Accept an invitation](accept-an-invitation.md): the new membership shows at the next session.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
