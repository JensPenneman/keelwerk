# Compose modules into an app

<!-- page: template=flow-page/1 head=a1eff492 -->

`defineApp` builds the app from its modules, and `composeApp` refuses it with the first problem of severity error in the registry, whichever check raised it.

<!-- src: packages/core/src/dsl/define-app.ts:70-98, packages/core/src/registry/compose-app.ts:12-19 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Define an app from definers](define-an-app-from-definers.md).

## Diagram

```mermaid
flowchart TD
  START(["defineApp hands over its app"])
  S1[["Build the registry"]]
  S2{"Structural problem found?"}
  S3["Keep an empty registry and the problems"]
  S4["Run the later checks"]
  S5{"Any problem of severity error?"}
  E1(["E1: core.internal"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S4
  S3 --> S5
  S4 --> S5
  S5 -->|"yes"| E1
  S5 -->|"no"| E2
  click S1 href "build-the-registry.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
  class S1 link
```

Links in the diagram: [Build the registry](build-the-registry.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The registry holds a problem of severity `error`, such as two selected modules that provide one contract or a rule id with the reserved prefix. | A thrown `KeelwerkError`: message `<problem>: <text>`, `details` hold the first error problem, such as `duplicateModuleIds`. | [compose-app.test.ts](../../packages/core/src/registry/compose-app.test.ts): "missingModules: composeApp refuses with a named problem, not a string (a required module that is not selected)"; [compose-app.test.ts](../../packages/core/src/registry/compose-app.test.ts): "defineApp refuses the same apps at runtime when the compiler is bypassed" |
| E2 | `ok` | The registry holds no error; warnings stay in it, among them an extension point with fewer fillers than it needs. | The app value with its `registry`. | [compose-app.test.ts](../../packages/core/src/registry/compose-app.test.ts): "an asynchronous reaction composes: the boot check, not compose, needs a worker for it"; [cardinality.test.ts](../../packages/core/test/registry/cardinality.test.ts): "a set point with min 1 and no filler warns at compose and is refused at boot" |

<!-- src: packages/core/src/registry/compose-app.ts:16-18, packages/core/src/dsl/composition-refusal.ts:8-14, packages/core/src/dsl/define-app.ts:87-97, packages/core/src/registry/compose-app.test.ts:209, packages/core/src/registry/compose-app.test.ts:234, packages/core/src/registry/compose-app.test.ts:248, packages/core/src/registry/check-contract-providers.ts:12-33, packages/core/src/registry/check-own-module-rule-ids.ts:11-25, packages/core/src/registry/bind-extension-fills.ts:95, packages/core/src/registry/check-extension-cardinality.ts:11-30, packages/core/test/registry/cardinality.test.ts:41, packages/core/test/registry/cardinality.test.ts:102, packages/core/test/registry/cardinality.test.ts:124 -->

## Steps

- **S1** `defineApp` puts the core module first, fills the options left out with empty values, and builds the registry once.
- **S2** A structural problem makes the module list unusable: `missingModules`, `duplicateModuleIds`, `reservedModuleIds`, `invalidModuleIds`, `invalidAppId`, `camelCaseCollisions` or `dependencyCycles`. The first module with an id wins a duplicate.
- **S3** The registry then holds no entries and carries only the problems found so far.
- **S4** Name checks cover ids, action, relation and event names, reserved names, duplicate names and prefixes. Module checks cover `requires`, contributions, conditions, executors and rule targets. The surface checks and the later checks add their problems; two of them refuse two selected modules that provide one contract (`contractProvidedTwice`, named on the second provider) and a declared rule whose id starts with `core.ownModule.` (`reservedRuleIds`).
- **S5** `composeApp` takes the first problem with severity `error`; the order is the order the checks ran. A caller that already built the registry passes it in.
- An extension point with fewer fillers than it needs (its `min`, else one for a `single` point without a default) is the warning `emptyExtensionPoints` here. [Start and stop the runtime](start-and-stop-the-runtime.md) refuses it as an error.
- Each check has a sound twin: an app of the same shape without the fault, which raises no problem of that name. See [compose-twins.test.ts](../../packages/core/src/registry/compose-twins.test.ts).

<!-- src: packages/core/src/dsl/define-app.ts:76-97, packages/core/src/registry/build-registry.ts:56-65, packages/core/src/registry/build-registry.ts:106-131, packages/core/src/registry/select-modules.ts:10-11, packages/core/src/registry/compose-app.ts:12-19, packages/core/src/registry/compose-twins.test.ts:15-17, packages/core/src/registry/m2-compose-checks.ts:62-63, packages/core/src/dsl/define-app.ts:87-96, packages/core/src/registry/check-contract-providers.ts:12-33, packages/core/src/registry/check-own-module-rule-ids.ts:11-25, packages/core/src/registry/bind-extension-fills.ts:95 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/registry/compose-app.ts:12-19 -->

## Where to go next

- [Build the registry](build-the-registry.md): how the entries and problems are built.
- [Check an app before start](check-an-app-before-start.md): identifier grammar, internal commands and flags.
- [Check version changes of an app](check-version-changes-of-an-app.md): the checks of the declared API versions.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
