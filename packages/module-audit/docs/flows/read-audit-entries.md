# Read audit entries

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator who entered the tenant, or a tenant admin or owner, lists or reads its audit entries with `audit.entry.query` or `audit.entry.get`.

<!-- src: packages/module-audit/src/policies/entry/operator.ts:5-10, packages/module-audit/src/policies/entry/tenant-admin.ts:6-12, packages/module-audit/test/readers.test.ts:38-54 -->

Reached from: [Audit module flows](README.md), [@keelwerk/module-audit](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Record an event](record-an-event.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller calls audit.entry.query or get"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Operator who entered the tenant?"}
  S4{"Person with admin or owner membership?"}
  S5{"Caller is anonymous?"}
  E1(["E1: shared"])
  E2(["E2: ok 200"])
  E3(["E3: core.unauthenticated 401"])
  E4(["E4: core.forbidden 403"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 -->|"yes"| E3
  S5 -->|"no"| E4
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E2 ok
  class E3,E4 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                 | When                                                                                                          | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                             |
| --- | ---------------------- | ------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`               | Shared endings of every action call: a common step refuses the call first.                                    | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                  |
| E2  | `ok`                   | The caller is an operator who entered the tenant, or a person with the members role `admin` or `owner` in it. | 200: `query` answers `items`, `get` answers `list`; both hold only the entries of this tenant.                                    | [readers.test.ts](../../test/readers.test.ts): "an operator's client scoped to the tenant and members' admin and owner read the entries"; [with-accounts.test.ts](../../test/with-accounts.test.ts): "a tenant's entries are invisible in another tenant"             |
| E3  | `core.unauthenticated` | The caller is anonymous.                                                                                      | 401.                                                                                                                              | [readers.test.ts](../../test/readers.test.ts): "a plain user, a members' member, an anonymous caller and globex's admin and an operator's client scoped to globex read none of acme's"                                                                                |
| E4  | `core.forbidden`       | A plain person, a member without `admin` or `owner`, or a role word or foreign membership alone calls.        | 403.                                                                                                                              | [readers.test.ts](../../test/readers.test.ts): "a role admin or owner that no membership of members stands behind reads no entry"; [readers.test.ts](../../test/readers.test.ts): "a membership of another module's kind with the role admin or owner reads no entry" |

<!-- src: packages/module-audit/test/readers.test.ts:38-54, packages/module-audit/test/with-accounts.test.ts:136, packages/module-audit/test/readers.test.ts:95-110, packages/module-audit/test/readers.test.ts:68-93, packages/module-audit/src/lib/is-tenant-admin.ts:8-17, packages/core/src/invoker/stages/authorize.ts:41-44 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** A refusal by a common step ends the call there.
- **S3** The rule `audit.entry.operator` allows `read` to an operator. The operator reads only the tenant it entered: an operator scoped to another tenant reads none of these entries.
- **S4** The rule `audit.entry.tenantAdmin` allows a person whose membership has the kind `members.membership`, the role `admin` or `owner`, in the tenant of the call. A role word alone decides nothing.
- **S5** A caller no rule allows gets `core.unauthenticated` when anonymous and `core.forbidden` otherwise. Without the Members module, only operators pass.
- Entries of an erased data subject do not appear in a list or a read; other people's entries stay.

<!-- src: packages/module-audit/src/policies/entry/operator.ts:5-10, packages/module-audit/test/readers.test.ts:95-124, packages/module-audit/src/policies/entry/tenant-admin.ts:6-12, packages/module-audit/src/lib/is-tenant-admin.ts:8-17, packages/module-audit/src/lib/is-tenant-admin.test.ts:33-71, packages/module-audit/test/readers.test.ts:56-66, packages/module-audit/test/readers.test.ts:108-110, packages/module-audit/test/erasure.test.ts:17, packages/core/src/invoker/stages/authorize.ts:41-44 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-audit/src/base.ts:4-9 -->

## Where to go next

- [Record an event](record-an-event.md): how the entries read here are written.
- [Refuse a write to an entry](refuse-a-write-to-an-entry.md): what a write to an entry answers.
- [Audit module flows](README.md): every flow of this package.
- [@keelwerk/module-audit](../../README.md): what the package adds and how to use it.
