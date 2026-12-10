# Define a deployment

<!-- page: template=flow-page/1 head=a1eff492 -->

`defineDeployment` keeps the deployment file's members and refuses it when a deployment-level contract that a module requires has no provider.

<!-- src: packages/core/src/dsl/define-deployment.ts:117-143 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Compose modules into an app](compose-modules-into-an-app.md).

## Diagram

```mermaid
flowchart TD
  START(["A deployment file calls defineDeployment"])
  S1["Collect the contracts the infrastructure provides"]
  S2{"Every deployment contract has a provider?"}
  S3["Mark the value as a deployment"]
  E1(["E1: core.internal"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

The refusal is a thrown `KeelwerkError` with the code `core.internal`. Its message reads `missingInfrastructure: <text>` and its `details` hold the named problem.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | A module of a listed app requires a contract at level `deployment` and no infrastructure entry provides it. | A throw naming `missingInfrastructure`: message "No infrastructure entry provides the contract '<contract>', which '<module>' of app '<app>' requires."; `details` hold `module` and `ref` (the contract). | [define-deployment.test.ts](../../packages/core/src/dsl/define-deployment.test.ts): "repeats missingInfrastructure at runtime"; [define-deployment-entries.test.ts](../../packages/core/src/dsl/define-deployment-entries.test.ts): "still refuses missingInfrastructure when only entries without provides are listed" |
| E2 | `ok` | Every required deployment contract has a provider. | The members of the file, with `kind` set to `deployment`. | [define-deployment.test.ts](../../packages/core/src/dsl/define-deployment.test.ts): "keeps the members of the deployment file and marks the value"; [define-deployment.test.ts](../../packages/core/src/dsl/define-deployment.test.ts): "accepts an infrastructure entry that provides the contract" |

<!-- src: packages/core/src/dsl/define-deployment.ts:124-142, packages/core/src/dsl/composition-refusal.ts:8-14, packages/core/src/dsl/define-deployment.ts:143, packages/core/src/dsl/define-deployment.test.ts:40, packages/core/src/dsl/define-deployment-entries.test.ts:54, packages/core/src/dsl/define-deployment.test.ts:25, packages/core/src/dsl/define-deployment.test.ts:57 -->

## Steps

- **S1** The contracts come from the `provides` list of each infrastructure entry. An entry without `provides`, such as a data adapter factory, a ledger sink or the schema planner, provides nothing.
- **S2** Each module of each listed app is read. Only a requirement of kind `contract` at level `deployment` counts; other requirements are not checked here.
- **S3** The value keeps every member of the file and adds `kind: 'deployment'`. It is the default export of the deployment file.
- The same check runs at the type level: a deployment that lacks a provider fails to compile with `missingInfrastructure`. The run-time check serves callers without the types.
- When a deployment starts, the runtime makes the same check again; see [Start and stop the runtime](start-and-stop-the-runtime.md).

<!-- src: packages/core/src/runtime/runtime-infrastructure.ts:99-126, packages/core/src/dsl/define-deployment.ts:118-120, packages/core/src/dsl/define-deployment.ts:123-131, packages/core/src/dsl/define-deployment.ts:143, packages/core/src/dsl/define-deployment.ts:32-42, packages/core/src/dsl/define-deployment.ts:117-122, packages/core/src/runtime/compose-phase.ts:68-87 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/dsl/define-deployment.ts:117-143 -->

## Where to go next

- [Start and stop the runtime](start-and-stop-the-runtime.md): the runtime repeats the check when it boots.
- [Compose modules into an app](compose-modules-into-an-app.md): the apps a deployment lists are composed first.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
