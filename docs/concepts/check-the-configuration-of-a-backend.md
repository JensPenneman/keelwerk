# Check the configuration of a backend

<!-- page: template=flow-page/1 head=a1eff492 -->

Before a backend is created, every module its `config` names must be a module of the app that declares a configuration shape.

<!-- src: packages/core/src/control/create-backend.ts:75-87 -->

Reached from: [Create a backend](create-a-backend.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["createBackend checks config"])
  S1{"Module is in the app or is core?"}
  S2{"Module declares a config shape?"}
  S3{"Every name in config checked?"}
  S4[["Check the values of a configuration"]]
  E1(["E1: core.validation 422"])
  E2(["E2: core.validation 422"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| S1
  S3 -->|"yes"| S4
  S4 --> E3
  click S4 href "check-the-values-of-a-configuration.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2 err
  class S4 link
```

Links in the diagram: [Check the values of a configuration](check-the-values-of-a-configuration.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | `config` names a module that the app does not select and that is not `core`. | 422: `The app has no module "<id>" to configure.` with an issue at the module id. | [secret-requests.test.ts](../../packages/testing/test/kernel/secret-requests.test.ts): "backend config naming an unknown module, an undeclared config or a bad value is a validation error" |
| E2 | `core.validation` | The named module declares no config shape. | 422: `Module "<id>" declares no configuration.` with an issue at the module id. | [secret-requests.test.ts](../../packages/testing/test/kernel/secret-requests.test.ts): "backend config naming an unknown module, an undeclared config or a bad value is a validation error" |
| E3 | `continues` | Every named module is in the app and has a shape. | No answer is sent here; the values are checked next. | none |

<!-- src: packages/core/src/control/create-backend.ts:75-87, packages/testing/test/kernel/secret-requests.test.ts:134 -->

## Steps

- **S1** A module is found among the app's modules by id. `core` needs no module entry: the core has its own shape.
- **S2** The shape is the module's `config` shape, or for `core` the built-in `coreBackendConfig`.
- **S3** All names of `config` are checked in turn; the first failure refuses the backend.
- **S4** The values are checked for every module of the app, the core included, also for a module `config` does not name.

<!-- src: packages/core/src/control/create-backend.ts:27-30, packages/core/src/control/create-backend.ts:75-92 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/control/create-backend.ts:75-87 -->

## Where to go next

- [Check the values of a configuration](check-the-values-of-a-configuration.md): the values of each module.
- [Create a backend](create-a-backend.md): the whole create.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
