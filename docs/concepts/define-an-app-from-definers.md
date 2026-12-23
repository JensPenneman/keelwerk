# Define an app from definers

<!-- page: template=flow-page/1 head=1c56deda -->

A module's files call define functions that build its entities and parts; a name or option that breaks a rule is refused when the call runs.

<!-- src: packages/core/src/dsl/define-entity.ts:174-204, packages/core/src/dsl/define-module.ts:21-83, packages/core/src/dsl/composition-refusal.ts:8-14 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Compose modules into an app](compose-modules-into-an-app.md).

## Diagram

```mermaid
flowchart TD
  START(["A module file calls its definers"])
  S1{"Prefix is a TypeID prefix?"}
  S2{"Field names are plain names?"}
  S3{"Unique personal fields keep all tag bits?"}
  S4{"Unique personal fields keep tenant keys?"}
  S5{"Contains fields hold at most 1024?"}
  S6["Build the entity value"]
  S7{"Entity names are plain names?"}
  S8{"Own config entity beside configAccess?"}
  S9{"Each part has one reference?"}
  S10["Build the module"]
  E1(["E1: core.internal"])
  E2(["E2: core.internal"])
  E3(["E3: core.internal"])
  E4(["E4: core.internal"])
  E5(["E5: core.internal"])
  E6(["E6: core.internal"])
  E7(["E7: core.internal"])
  E8(["E8: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 --> S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 -->|"yes"| E6
  S8 -->|"no"| S9
  S9 -->|"no"| E7
  S9 -->|"yes"| S10
  S10 --> E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E8 ok
  class E1,E2,E3,E4,E5,E6,E7 err
```

## Endings

Every refusal is a thrown `KeelwerkError` with the code `core.internal`. Its message reads `<problem>: <text>` and its `details` hold the named problem with its reference.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | `defineEntity` gets a `prefix` that is not lower-case letters and underscores, starting and ending with a letter. | A throw naming the problem `invalidTypeIdPrefix`, reference the prefix. | [define-entity.test.ts](../../packages/core/src/dsl/define-entity.test.ts): "a TypeID prefix must match the pattern" |
| E2 | `core.internal` | A field name is not camelCase without consecutive capitals. | A throw naming `invalidFieldName`, reference `<prefix>.<field>`. | [define-entity.test.ts](../../packages/core/src/dsl/define-entity.test.ts): "a field name must be camelCase without consecutive capitals" |
| E3 | `core.internal` | A personal field is unique and sets `eq.bits`. | A throw naming `uniquePersonalFieldTruncatedTags`. | [define-entity.test.ts](../../packages/core/src/dsl/define-entity.test.ts): "eq.bits on a unique personal field is refused, however uniqueness is declared" |
| E4 | `core.internal` | A personal field is unique and sets `keys: 'subject'`. | A throw naming `uniquePersonalFieldSubjectKeys`. | [define-entity.test.ts](../../packages/core/src/dsl/define-entity.test.ts): "keys: 'subject' on a unique personal field is refused" |
| E5 | `core.internal` | A personal field offers the `contains` query and has no `maxLength`, or one above 1024. | A throw naming `containsNeedsMaxLength`. | [define-entity.test.ts](../../packages/core/src/dsl/define-entity.test.ts): "contains needs a maxLength of at most 1,024" |
| E6 | `core.internal` | `defineModuleBase` gets an entity key that is no plain name, or `config` beside `configAccess`. | A throw naming `invalidEntityName` or `configEntityTaken`, reference `<module>.<entity>`. | [define-module-base.test.ts](../../packages/core/src/dsl/define-module-base.test.ts): "refuses an entity key with consecutive capitals as invalidEntityName"; [config-entity.test.ts](../../packages/core/src/dsl/config-entity.test.ts): "refuses an own config entity with configAccess (configEntityTaken)" |
| E7 | `core.internal` | `defineModule` finds one part mounted under two references. | A throw naming `partMountedTwice`, with both references in the message. | [define-module.test.ts](../../packages/core/src/dsl/define-module.test.ts): "refuses a part mounted under two references" |
| E8 | `ok` | Every check passes. | The entity value, or the module with its parts, entities and contributions. | [define-module.test.ts](../../packages/core/src/dsl/define-module.test.ts): "carries the top-level policies and the empty sections"; [define-entity.test.ts](../../packages/core/src/dsl/define-entity.test.ts): "a well-formed entity is accepted" |

<!-- src: packages/core/src/dsl/refuse-entity-definition.ts:41-93, packages/core/src/dsl/define-module-base.ts:15-37, packages/core/src/dsl/stamp-refs.ts:7-19, packages/core/src/dsl/composition-refusal.ts:8-14, packages/core/src/dsl/define-entity.test.ts:18, packages/core/src/dsl/define-entity.test.ts:36, packages/core/src/dsl/define-entity.test.ts:63, packages/core/src/dsl/define-entity.test.ts:82, packages/core/src/dsl/define-entity.test.ts:107, packages/core/src/dsl/define-entity.test.ts:120, packages/core/src/dsl/define-module-base.test.ts:11, packages/core/src/dsl/config-entity.test.ts:61, packages/core/src/dsl/define-module.test.ts:25, packages/core/src/dsl/define-module.test.ts:33 -->

## Steps

- **S1** `defineEntity` reads the `prefix` first: 1 to 63 characters, lower-case letters and underscores, starting and ending with a letter.
- **S2** Every key of `fields` is checked before any option, so a bad name wins over a bad option.
- **S3** A field is unique when it sets `unique`, merges as `exclusive`, or sits in a unique index. A unique personal field keeps its full equality tag.
- **S4** A unique personal field keeps its tags under a tenant key, so `keys: 'subject'` is refused. Fields are checked one after another.
- **S5** The `contains` query on a personal field needs a `maxLength` of at most 1024; longer text uses search.
- **S6** Indexed fields are marked as indexed unless the field says `personal: false`. The entity value takes defaults for every option left out.
- **S7** `defineModuleBase` checks each entity key of the base.
- **S8** With `configAccess`, the core owns the entity `config` and refuses a base's own. With a configuration shape as well, the base gains that entity, one notice row per tenant.
- **S9** `defineModule` stamps each action, effect, service, reaction, schedule and rule with its reference, such as `auth.credential.revoke`. A part with a second, different reference is refused.
- **S10** The module value holds the base, its entities with their actions, the parts, and each contribution and conditional section; sections left out are empty.
- Definers such as `defineCommand`, `defineQuery`, `defineHook`, `defineFill`, `defineCondition`, `defineContribution`, `defineProcess`, `defineContract` and `defineFlag` return a record of what they are given and refuse nothing.

<!-- src: packages/core/src/dsl/refuse-entity-definition.ts:7-93, packages/core/src/dsl/define-entity.ts:174-204, packages/core/src/dsl/define-module-base.ts:15-45, packages/core/src/dsl/config-entity.ts:38-55, packages/core/src/dsl/stamp-refs.ts:42-69, packages/core/src/dsl/define-module.ts:25-82, packages/core/src/dsl/define-command.ts:192-205, packages/core/src/dsl/define-query.ts:115-127, packages/core/src/dsl/define-hook.ts:23-32, packages/core/src/dsl/define-fill.ts:18-29, packages/core/src/dsl/define-condition.ts:19-24, packages/core/src/dsl/define-contribution.ts:54-65, packages/core/src/dsl/define-process.ts:93-100, packages/core/src/dsl/define-contract.ts:18-23, packages/core/src/dsl/define-flag.ts:61-63 -->

## Settings and limits

- A TypeID prefix has 1 to 63 characters.
- A personal field with the `contains` query holds at most 1024 characters.

<!-- src: packages/core/src/dsl/refuse-entity-definition.ts:7, packages/core/src/dsl/refuse-entity-definition.ts:10, packages/core/src/dsl/refuse-entity-definition.ts:83-92 -->

## Where to go next

- [Compose modules into an app](compose-modules-into-an-app.md): the modules become one app and are checked together.
- [Build an effect value](build-an-effect-value.md): a decision calls an effect part.
- [Define a deployment](define-a-deployment.md): the deployment file that lists apps.
- [Define the API versions of an app](define-the-api-versions-of-an-app.md): the dated versions an app declares.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
