# Read the configuration of a tenant

<!-- page: template=flow-page/1 head=1c56deda -->

A caller reads a module's settings as they hold in one tenant, the tenant's members over the backend's, with every set secret withheld.

<!-- src: packages/core/src/generated-actions/config-get.ts:12-47, packages/core/src/model/config-view.ts:19-30 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Life of an action call](life-of-an-action-call.md), [Read rows with a generated action](read-rows-with-a-generated-action.md), [Change the configuration of a tenant](change-the-configuration-of-a-tenant.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A caller calls a module's config.get"])
  S1[["Life of an action call"]]
  S2{"Rule allows the caller?"}
  S3[["Read rows with a generated action"]]
  S4{"Stored values fit the module's shape?"}
  S5{"Read has settings of the module?"}
  S6{"Rules allow the notice row?"}
  S7["Withhold every set secret"]
  E1(["E1: core.forbidden 403"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.internal 500"])
  E4(["E4: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E1
  S6 -->|"yes"| S7
  S7 --> E4
  click S1 href "life-of-an-action-call.md"
  click S3 href "read-rows-with-a-generated-action.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
  class S1,S3 link
```

Links in the diagram: [Life of an action call](life-of-an-action-call.md), [Read rows with a generated action](read-rows-with-a-generated-action.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.forbidden` | The rules refuse `get` of the tenant's notice row. | 403. An anonymous caller refused at the gate gets `core.unauthenticated`, 401, as for every action that is not public. | [tenant-config.test.ts](../../packages/testing/test/kernel/tenant-config.test.ts): "a user without the rule is forbidden"; [tenant-config-rules.test.ts](../../packages/testing/test/kernel/tenant-config-rules.test.ts): "%s: before a set, then after one" |
| E2 | `core.internal` | The stored values, over the defaults, break the module's shape, or the shape is asynchronous. | 500 naming the module, such as `The stored configuration of module "<module>" is not valid.` | [module-config-of.test.ts](../../packages/core/src/invoker/module-config-of.test.ts): "stored values the shape rejects are internal and name the module, never returned raw"; [module-config-of.test.ts](../../packages/core/src/invoker/module-config-of.test.ts): "an asynchronous config shape is internal" |
| E3 | `core.internal` | The read gets no settings of the module. | 500: `"<module>.config.get" has no configuration to read.` | [config-actions.test.ts](../../packages/core/src/generated-actions/config-actions.test.ts): "a read without a config is internal"; [config-actions.test.ts](../../packages/core/src/generated-actions/config-actions.test.ts): "a read of an entity without a config shape is internal" |
| E4 | `ok` | The values fit the shape. | 200 with `values`: every setting that has a value, each set secret as `kw:withheld`. | [tenant-config.test.ts](../../packages/testing/test/kernel/tenant-config.test.ts): "config.get withholds a set secret and the stored row holds a kwc1 tenant text"; [tenant-config-repeat.test.ts](../../packages/testing/test/kernel/tenant-config-repeat.test.ts): "two tenants with one command id both store their values and each reads only its own" |

<!-- src: packages/core/src/dsl/config-entity.ts:38-55, packages/core/src/invoker/module-config-of.ts:14-25, packages/core/src/generated-actions/config-get.ts:17-47, packages/core/src/model/config-view.ts:20-30, packages/core/src/authorization/evaluate-gate.ts:69-98, packages/core/src/generated-actions/config-get.ts:28-45, packages/core/src/dsl/config-start-row.ts:3-11, packages/core/src/invoker/stages/authorize.ts:41-43, packages/testing/test/kernel/tenant-config.test.ts:132, packages/testing/test/kernel/tenant-config-rules.test.ts:164, packages/testing/test/kernel/tenant-config-rules.test.ts:170, packages/core/src/invoker/module-config-of.test.ts:30, packages/core/src/invoker/module-config-of.test.ts:45, packages/core/src/generated-actions/config-actions.test.ts:81, packages/core/src/generated-actions/config-actions.test.ts:89, packages/testing/test/kernel/tenant-config.test.ts:52, packages/testing/test/kernel/tenant-config-repeat.test.ts:23 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call. The action takes no input and runs in a tenant only.
- **S2** The `config` entity's rules decide, with a selector's deny and the core's allow of the module's own service principal. The gate judges a get as any read of a row.
- **S3** The read runs as a generated read, in a read-only unit of the tenant.
- **S4** The tenant's scope holds each module's settings with the tenant's members over the backend's. They are checked against the shape, which fills its defaults.
- **S5** The invoker hands every read the settings of its scope, so only a read without them ends here.
- **S6** The read plan judges the tenant's stored notice row, or the start row before a first set: the tenant's id, `fields` empty, `revision` 0.
- **S7** A secret member that has a value reads as `kw:withheld`; an unset one stays absent. No sealed text and no plain secret is answered.

<!-- src: packages/core/src/registry/generated-action-schemas.ts:52-53, packages/core/src/generated-actions/config-actions.test.ts:41, packages/core/src/authorization/evaluate-gate.ts:69-98, packages/core/src/authorization/rule-covers.ts:9-20, packages/core/src/authorization/own-module-rules.ts:31-41, packages/core/src/generated-actions/run-generated-read.ts:47-96, packages/core/src/invoker/stages/tenant-scope-of.ts:54-65, packages/core/src/invoker/module-config-of.ts:14-25, packages/core/src/invoker/stages/execute.ts:149, packages/core/src/generated-actions/config-get.ts:28-45, packages/core/src/dsl/config-start-row.ts:3-11, packages/core/src/model/config-view.ts:20-30, packages/core/src/model/config-view.test.ts:15 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/generated-actions/config-get.ts:17-47 -->

## Where to go next

- [Change the configuration of a tenant](change-the-configuration-of-a-tenant.md): how a tenant sets the values read here.
- [Read rows with a generated action](read-rows-with-a-generated-action.md): the read-only unit every generated read opens.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
