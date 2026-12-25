# Change the configuration of a tenant

<!-- page: template=flow-page/1 head=1c56deda -->

A caller changes a module's settings for one tenant; later calls in that tenant read them, and `config.changed` names the members set.

<!-- src: packages/core/src/invoker/stages/store-tenant-config.ts:24-101, packages/core/src/generated-actions/config-set.ts:26-61 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Life of an action call](life-of-an-action-call.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller calls a module's config.set"])
  S1[["Life of an action call"]]
  S2{"Rule allows the caller?"}
  S3{"Process holds a tenant configuration store?"}
  S4{"Live receipt of the command id?"}
  S5{"Rules allow the notice row?"}
  S6{"Members and merged values fit the shape?"}
  S7["Seal secrets under the tenant key"]
  S8{"Control step already has a receipt?"}
  S9{"Row unchanged since the read?"}
  S10["Store the control row"]
  S11["Write the notice row and events"]
  S12{"Notice step succeeds?"}
  E1(["E1: core.forbidden 403"])
  E2(["E2: core.unavailable 503"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.idempotency_mismatch 422"])
  E5(["E5: core.conflict 409"])
  E6(["E6: core.internal 500"])
  E7(["E7: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes, same request"| E7
  S4 -->|"yes, other request"| E4
  S4 -->|"no"| S5
  S5 -->|"no"| E1
  S5 -->|"yes"| S6
  S6 -->|"no"| E3
  S6 -->|"yes"| S7
  S7 --> S8
  S8 -->|"no"| S9
  S8 -->|"same request"| S11
  S8 -->|"other request"| E4
  S9 -->|"no"| E5
  S9 -->|"yes"| S10
  S10 --> S11
  S11 --> S12
  S12 -->|"yes"| E7
  S12 -->|"receipt of another call"| E4
  S12 -->|"rule refuses"| E1
  S12 -->|"fails"| E6
  click S1 href "life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E7 ok
  class E1,E2,E3,E4,E5,E6 err
  class S1 link
```

Links in the diagram: [Life of an action call](life-of-an-action-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.forbidden` | The rules refuse this change of the tenant's notice row. | 403 and no event. A refusal before the store stores nothing; one at the notice step keeps the values. | [tenant-config-rules.test.ts](../../packages/testing/test/kernel/tenant-config-rules.test.ts): "%s: a set refused before the store stores nothing"; [tenant-config-rules.test.ts](../../packages/testing/test/kernel/tenant-config-rules.test.ts): "a set refused at the notice step keeps its values, adds no notice and stays refused for its command id" |
| E2 | `core.unavailable` | The invoker was built without a store for tenant configuration. | 503: "No control store holds tenant configuration in this process." Nothing is stored. | [execute.test.ts](../../packages/core/src/invoker/stages/execute.test.ts): "a configSet without a port is unavailable" |
| E3 | `core.validation` | A member is unknown, a secret member is not a text, is `kw:withheld` or stands at a nested position, or the values merged over the stored ones break the shape. | 422; issue paths start at the module, as in `The configuration of "<module>" is not valid.` Nothing is stored. Send a secret member only to change it: `config.get` answers a set one as `kw:withheld`. | [tenant-config.test.ts](../../packages/testing/test/kernel/tenant-config.test.ts): "a member the shape does not declare is validation"; [tenant-config.test.ts](../../packages/testing/test/kernel/tenant-config.test.ts): "the withheld marker given back as a secret value is validation and keeps the stored secret" |
| E4 | `core.idempotency_mismatch` | The command id names an earlier call in this tenant that differs from this one. | 422. Nothing is stored and no event is sent. | [tenant-config-repeat.test.ts](../../packages/testing/test/kernel/tenant-config-repeat.test.ts): "two modules with one command id: the second is core.idempotency_mismatch and stores and sends nothing"; [tenant-config-repeat.test.ts](../../packages/testing/test/kernel/tenant-config-repeat.test.ts): "a repeat with other values is core.idempotency_mismatch and stores and sends nothing" |
| E5 | `core.conflict` | Another change of the tenant's row lands between the read and the write. | 409: `The configuration of "<module>" changed meanwhile; read it again.` Nothing is stored. | [create-control-tenant-configs.test.ts](../../packages/core/src/control/create-control-tenant-configs.test.ts): "a row whose version is not the one the read answered is conflict"; [create-control-tenant-configs.test.ts](../../packages/core/src/control/create-control-tenant-configs.test.ts): "a row that appeared after a read of none is conflict, and one that vanished too" |
| E6 | `core.internal` | A reaction or the notice write throws after the values were stored. | 500. The values stay stored and no `config.changed` is sent; repeat with the same command id and values. | [tenant-config-repeat.test.ts](../../packages/testing/test/kernel/tenant-config-repeat.test.ts): "a failure between the two units leaves the call repeatable"; [tenant-config-repeat.test.ts](../../packages/testing/test/kernel/tenant-config-repeat.test.ts): "a repeat with the same values after a failed second step finishes the call and sends config.changed once" |
| E7 | `ok` | The values are stored and the notice row and `config.changed` are written. | 200 with `fields`, the names of the members set; a repeat with the same command id gets the same answer. | [tenant-config.test.ts](../../packages/testing/test/kernel/tenant-config.test.ts): "a tenant owner changes a setting through knobs.config.set and peek reads it in that tenant only"; [tenant-config-repeat.test.ts](../../packages/testing/test/kernel/tenant-config-repeat.test.ts): "a true repeat after success replays: the same answer, marked replayed, no control write, no event" |

<!-- src: packages/core/src/dsl/config-entity.ts:38-55, packages/core/src/registry/generated-action-entry.ts:20-23, packages/core/src/invoker/stages/store-tenant-config.ts:48-50, packages/core/src/control/create-control-tenant-configs.ts:25-64, packages/core/src/control/create-control-tenant-configs.ts:100-112, packages/core/src/write-path/assert-same-request.ts:12-27, packages/core/src/control/create-control-tenant-configs.ts:125-131, packages/core/src/control/create-control-tenant-configs.ts:149-157, packages/core/src/invoker/stages/execute.ts:69-81, packages/core/src/generated-actions/config-set.ts:33-61, packages/core/src/invoker/stages/store-tenant-config.ts:69-81, packages/core/src/write-path/check-config-notice.ts:19-69, packages/core/src/write-path/check-written-items.ts:26-34, packages/core/src/dsl/config-start-row.ts:3-11, packages/testing/test/kernel/tenant-config-rules.test.ts:92, packages/testing/test/kernel/tenant-config-rules.test.ts:117, packages/core/src/invoker/stages/execute.test.ts:187, packages/testing/test/kernel/tenant-config.test.ts:88, packages/testing/test/kernel/tenant-config.test.ts:235, packages/testing/test/kernel/tenant-config.test.ts:78, packages/testing/test/kernel/tenant-config-repeat.test.ts:42, packages/testing/test/kernel/tenant-config-repeat.test.ts:80, packages/core/src/control/create-control-tenant-configs.test.ts:248, packages/core/src/control/create-control-tenant-configs.test.ts:259, packages/testing/test/kernel/tenant-config-repeat.test.ts:106, packages/testing/test/kernel/tenant-config-repeat.test.ts:120, packages/testing/test/kernel/tenant-config.test.ts:24, packages/testing/test/kernel/tenant-config-repeat.test.ts:145 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call. The input is `values`, an object of the members to set; it runs in a tenant only.
- **S2** The `config` entity's rules decide, with a selector's deny and the core's allow of the module's own service principal. The gate judges a set as any change of a row.
- **S3** The runtime always gives the invoker this store, so only an invoker built without it ends here.
- **S4** The command id's receipt is read in the tenant; a live one skips the store, and the write path answers from it. A malformed command id is refused first.
- **S5** Every set changes the notice row: the stored row, or before a first set the start row. `where` tests that row, `check` the row after; field lists compare the two.
- **S6** Each given member must be in the shape, a secret member as text other than `kw:withheld`. The backend's, then the tenant's stored, then the given values must fit the shape.
- **S7** Each given secret is sealed under the tenant's key as a `kwc1` text that names backend, tenant, module and member. The tenant's key is made at its first seal.
- **S8** The control step runs under its own command id, made from the tenant and the caller's command id. Its receipt covers the module and the values, every secret withheld.
- **S9** The control unit loads the tenant's row again; its version must still be the one the check read.
- **S10** One `core.tenantConfig` row per module and tenant keeps the members the tenant set. Members the call does not name keep their stored values.
- **S11** The command writes the tenant's notice row and sends `config.changed` with the sorted member names and the revision, never a value. A first set sends `config.created` before it.
- **S12** Any failure after the store leaves the values stored. After an internal, unavailable or retryable error, a repeat with the same command id and values finishes it with one `config.changed`.

<!-- src: packages/core/src/registry/generated-action-schemas.ts:54-58, packages/core/src/authorization/evaluate-gate.ts:69-98, packages/core/src/authorization/rule-covers.ts:9-20, packages/core/src/authorization/own-module-rules.ts:31-41, packages/core/src/authorization/operation-of.ts:22, packages/core/src/fields/config-schema.ts:3-20, packages/core/src/dsl/config-entity.ts:38-55, packages/core/src/runtime/invoker-options-of.ts:75-77, packages/core/src/invoker/stages/store-tenant-config.ts:61-86, packages/core/src/write-path/check-config-notice.ts:19-69, packages/core/src/write-path/check-written-items.ts:26-34, packages/core/src/dsl/config-start-row.ts:3-11, packages/core/src/control/create-control-tenant-configs.ts:25-64, packages/core/src/control/create-control-tenant-configs.ts:100-123, packages/core/src/keys/config-secrets.ts:35-59, packages/core/src/keys/create-key-service.ts:132-141, packages/core/src/control/tenant-config-command-id.ts:4-12, packages/core/src/control/create-control-tenant-configs.ts:124-158, packages/core/src/generated-actions/config-set.ts:33-61, packages/core/src/invoker/stages/execute.ts:69-81, packages/core/src/write-path/is-recorded-failure.ts:8-23, packages/testing/test/kernel/tenant-config.test.ts:146, packages/testing/test/kernel/tenant-config.test.ts:41, packages/testing/test/kernel/tenant-config-repeat.test.ts:120 -->

- The start row is the tenant's notice row before any set: the tenant's id, `fields` empty and `revision` 0, with no version and no times.
- A `where` on `version`, `createdAt` or `updatedAt` meets no value in the start row: `ne`, `nin` and `isNull: true` hold, no other test does.
- An allow's field list must name every field a set changes: `revision` always, and `fields` when the member names change.
- An anonymous caller refused at the gate gets `core.unauthenticated`, 401, as for every action that is not public.
- When the notice step refuses the call, the receipt answers each repeat of the command id with that refusal. Only a new command id finishes the change.
- Without a command id, a repeat is a new change: the values are stored again and `config.changed` is sent again.
- A repeat that changes only a secret value is answered as the first call, because no receipt covers a secret value. Send a new command id to change a secret.
- A call in the tenant reads each module's settings with the tenant's members over the backend's. Actions, `explain` and effect executors read the same; a backend scope never sees them.
- New calls in the process that stores the row read the new values at once. A kept session, such as a socket's, reads them after its next session check. Other processes read them when the control namespace's change feed wakes them.
- When a tenant's `onTenantCreated` hook runs again, it reads the backend's values only, not the tenant's overrides.
- The REST transport serves no route for `<module>.config.get` and `<module>.config.set`. The module `core` has neither action.
- A set always runs at once: `defineApp` refuses an execution override of `<module>.config.set`, and a job of it is refused.

<!-- src: packages/core/src/dsl/config-start-row.ts:3-11, packages/core/src/conditions/evaluate-condition.ts:105-153, packages/core/src/write-path/check-written-items.ts:36-46, packages/testing/test/kernel/support/tenant-config-rules-kit.ts:228, packages/core/src/invoker/stages/authorize.ts:41-43, packages/testing/test/kernel/tenant-config-rules.test.ts:170, packages/core/src/pipeline/create-command-runner.ts:130-139, packages/core/src/invoker/stages/store-tenant-config.ts:63-100, packages/core/src/write-path/mask-input-members.ts:61-68, packages/testing/test/kernel/tenant-config-repeat.test.ts:161, packages/core/src/invoker/stages/tenant-scope-of.ts:43-65, packages/core/src/invoker/merge-tenant-config.ts:10-22, packages/core/src/explain/explain-target.ts:75, packages/core/src/executors/effect-config-of.ts:29, packages/core/src/invoker/stages/tenant-scope-of.test.ts:43, packages/core/src/runtime/invoker-options-of.ts:75-77, packages/core/src/invoker/open-session.ts:117, packages/transport-http/src/keep-socket-session.ts:17-31, packages/core/src/control/scope-directory-cache.ts:159-175, packages/core/src/runtime/create-runtime-control.ts:90-91, packages/transport-rest/src/build-route-table.ts:74-75, packages/testing/test/kernel/tenant-config.test.ts:97, packages/core/src/registry/generated-action-entry.ts:73-74, packages/core/src/registry/check-unknown-execution-overrides.ts:6-29, packages/core/src/effects/generated-job-refusal.ts:49-54, packages/testing/test/kernel/tenant-config-execution.test.ts:37 -->

## Settings and limits

- A receipt answers a repeat for `24` hours, the default window of a command, for the call and for its control step.

<!-- src: packages/core/src/write-path/default-receipt-window-ms.ts:2, packages/core/src/write-path/receipt-window-ms.ts:16-23 -->

## Where to go next

- [Read the configuration of a tenant](read-the-configuration-of-a-tenant.md): the values a tenant reads back, secrets withheld.
- [Reveal a secret](reveal-a-secret.md): how a module opens a tenant's sealed secret.
- [Take the receipt of a command](take-the-receipt-of-a-command.md): the receipt that answers a repeat.
- [Define an app from definers](define-an-app-from-definers.md): the base that gains the `config` entity.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
