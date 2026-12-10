# Find invitations of an erased person

<!-- page: template=flow-page/1 head=a1eff492 -->

When a person is erased, the module names the pending invitations to the person's addresses, so the core erases them too.

<!-- src: packages/module-members/src/contributions/to-core/fills/erasure-reach.ts:5-25, packages/core/src/subjects/reach-erasure.ts:14-27 -->

Reached from: [Members module flows](README.md), [@keelwerk/module-members](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["The erasure step asks members.invitations"])
  S1["Take the next address"]
  S2["Load its pending invitations"]
  S3{"More addresses are left?"}
  S4{"Any invitation was found?"}
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"yes"| S1
  S3 -->|"no"| S4
  S4 -->|"no"| E1
  S4 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E2 ok
```

## Endings

| End | Result          | When                                                             | The caller receives                                                                                                     | Proved by                                                                                                                                                                                                                                                 |
| --- | --------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | No invitation of the tenant is pending for any of the addresses. | No HTTP answer; an empty list goes back to the erasure step, which requests nothing.                                    | `packages/module-members/src/contributions/to-core/fills/erasure-reach.ts:15-22`                                                                                                                                                                          |
| E2  | `done`          | At least one pending invitation holds one of the addresses.      | No HTTP answer; the list of `members.invitation` ids goes back to the erasure step, which requests the erasure of each. | [erasure-reach.test.ts](../../test/erasure-reach.test.ts): "erasing a person erases the pending invitation to their address, in their tenant only"; [erasure-reach.test.ts](../../test/erasure-reach.test.ts): "another spelling of the address is found" |

<!-- src: packages/module-members/src/contributions/to-core/fills/erasure-reach.ts:15-22, packages/core/src/subjects/reach-erasure.ts:44-47, packages/core/src/subjects/reach-erasure.ts:59-79, packages/module-members/test/erasure-reach.test.ts:27, packages/module-members/test/erasure-reach.test.ts:119 -->

## Steps

- **S1** The erasure step calls the fill `members.invitations` with the addresses of the person. It calls it only when the person has addresses left after the addresses of other living subjects are dropped.
- **S2** Pending invitations are read by `email` and `status`. The address is compared by its keyed digest after normalising, so any spelling of it is found.
- **S3** The fill reads the invitations of the tenant of the erasure only; the same address in another tenant is not touched.
- **S4** The fill returns one `{ type: 'members.invitation', id }` per invitation, and no address. The step then requests the erasure of each id in one unit.

<!-- src: packages/core/src/subjects/reach-erasure.ts:40-47, packages/core/src/subjects/person-addresses.ts:5-12, packages/module-members/src/contributions/to-core/fills/erasure-reach.ts:14-23, packages/module-members/src/entities/invitation.ts:16, packages/module-members/test/erasure-reach.test.ts:27 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-members/src/contributions/to-core/fills/erasure-reach.ts:11-25 -->

## Where to go next

- [Settle an ended invitation](settle-an-ended-invitation.md): the other way a pending invitation loses its address.
- [Members module flows](README.md): every flow of this package.
- [@keelwerk/module-members](../../README.md): what the package adds and how to use it.
