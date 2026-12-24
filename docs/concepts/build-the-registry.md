# Build the registry

<!-- page: template=flow-page/1 head=a1eff492 -->

`buildRegistry` turns the modules of an app into checked entries for entities, actions, rules, services, streams and schedules, sorted by id.

<!-- src: packages/core/src/registry/build-registry.ts:101-201 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Compose modules into an app](compose-modules-into-an-app.md).

## Diagram

```mermaid
flowchart TD
  START(["defineApp builds the registry"])
  S1["Select and order the modules"]
  S2["Apply contributions and conditions"]
  S3["Run the name and module checks"]
  S4{"Structural problem found?"}
  S5["Build the entities"]
  S6{"Deprecation dates valid?"}
  S7["Build the action table"]
  S8["Build rules, reactions and hooks"]
  S9["Build service entries"]
  S10[["Build schedule entries"]]
  S11["Run the checks of the built parts"]
  S12["Build stream entries, sort every map"]
  E1(["E1: ok"])
  E2(["E2: core.internal"])
  E3(["E3: ok"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 -->|"yes"| E1
  S4 -->|"no"| S5
  S5 --> S6
  S6 -->|"no"| E2
  S6 -->|"yes"| S7
  S7 --> S8
  S8 --> S9
  S9 --> S10
  S10 --> S11
  S11 --> S12
  S12 --> E3
  click S10 href "build-schedule-entries.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E3 ok
  class E2 err
  class S10 link
```

Links in the diagram: [Build schedule entries](build-schedule-entries.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | A structural problem is found: a missing, duplicated, reserved or badly named module, a bad app id, or a dependency cycle. | A registry with no modules and empty maps, and the problems; nothing is thrown. | [compose-name-checks.test.ts](../../packages/core/src/registry/compose-name-checks.test.ts): "a structural problem leaves an empty registry beside the problems" |
| E2 | `core.internal` | An action declares a deprecation `at` or `sunset` that is not a calendar date or an instant with an offset. | A thrown `KeelwerkError`: problem `invalidDeprecationDate`, reference the action. | [action-entry-of.test.ts](../../packages/core/src/registry/action-entry-of.test.ts): "a date-time without an offset is refused for at and for sunset" |
| E3 | `ok` | No structural problem and no invalid deprecation date. | The whole registry with its problems; a problem of severity `error` may still be in it. | [build-registry.test.ts](../../packages/core/src/registry/build-registry.test.ts): "every map iterates in code point order of its keys" |

<!-- src: packages/core/src/registry/build-registry.ts:58-67, packages/core/src/registry/build-registry.ts:131-133, packages/core/src/registry/action-entry-of.ts:31-43, packages/core/src/registry/action-entry-of.ts:195-201, packages/core/src/registry/build-registry.ts:173-201, packages/core/src/registry/compose-name-checks.test.ts:225, packages/core/src/registry/action-entry-of.test.ts:48, packages/core/src/registry/build-registry.test.ts:48 -->

## Steps

- **S1** Modules are indexed by id, and the contracts they provide are collected. The order follows `requires` and the present `optional` modules, with the order of the list breaking ties.
- **S2** A contribution is active when its target module and its `when` modules are in the app; a conditional part when its `when` modules are. Others are dropped with a reason.
- **S3** The name, module and rule checks run and add problems; each module on a dependency cycle adds `dependencyCycles`.
- **S4** An error problem of a structural kind returns the empty registry at once; any other problem leaves the registry whole.
- **S5** Each entity gets a descriptor with its fields, tags, indexes and relations.
- **S6** The action table is checked here: a bad deprecation date throws instead of recording a problem.
- **S7** Actions come from the modules, their entities, the generated actions of each entity, the active contributions and conditional parts, and the app itself. A second action under one reference is dropped and `duplicateActions` is recorded.
- **S8** Rules, reactions and hooks are built, and extension-point fills are bound to their points. A point with fewer fillers than it needs gets the warning `emptyExtensionPoints`; the runtime refuses it at start.
- **S9** A service entry holds `ref`, `module`, `name` and the function, under the key `<module>.<name>`; it raises no problem.
- **S10** Each module's schedules are resolved against the action table.
- **S11** The checks of the built parts add their problems: column and table collisions, execution overrides, read rules, offline, internal, personal-output and prepare commands.
- **S12** A stream entry holds `key`, `record` and `readAs` with the module id in front; `offload` and `retention` appear only when declared. Every map is then sorted by id.

<!-- src: packages/core/src/registry/select-modules.ts:6-15, packages/core/src/registry/order-modules.ts:36-55, packages/core/src/registry/build-registry.ts:101-133, packages/core/src/registry/build-registry.ts:134-172, packages/core/src/registry/apply-contributions.ts:12-31, packages/core/src/registry/build-action-table.ts:25-105, packages/core/src/registry/build-service-entries.ts:6-22, packages/core/src/registry/build-stream-entries.ts:5-24, packages/core/src/registry/build-registry.ts:173-201, packages/core/src/registry/bind-extension-fills.ts:95, packages/core/src/registry/check-extension-cardinality.ts:11-30 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/registry/build-registry.ts:101-201 -->

## Where to go next

- [Build schedule entries](build-schedule-entries.md): the schedules of the modules.
- [Compose modules into an app](compose-modules-into-an-app.md): the registry's errors refuse the app.
- [Check an app before start](check-an-app-before-start.md): checks that run on the built registry.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
