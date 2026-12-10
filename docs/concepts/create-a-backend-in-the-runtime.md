# Create a backend in the runtime

<!-- page: template=flow-page/1 head=a1eff492 -->

The control path of the runtime checks the app and the placement, creates the backend row, makes the backend resolve at once and runs its `onBackendCreated` hooks.

<!-- src: packages/core/src/runtime/create-control-path.ts:153-205 -->

Reached from: [Run a control command](run-a-control-command.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator or the runtime creates a backend"])
  S1{"The command id has a live receipt?"}
  S2{"The app is in this process's catalogue?"}
  S3[["Check the placement and API version of a create"]]
  S4[["Create a backend"]]
  S5{"The create answered from a receipt?"}
  S6{"The backend resolves in the directory?"}
  S7[["Run the hooks of a backend or tenant"]]
  E1(["E1: core.validation 422"])
  E2(["E2: ok 200"])
  E3(["E3: ok 200"])
  E4(["E4: core.internal 500"])
  E5(["E5: passed through"])
  START --> S1
  S1 -->|"yes"| S4
  S1 -->|"no"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"continues"| S4
  S3 -->|"refused"| E5
  S4 -->|"throws"| E5
  S4 --> S5
  S5 -->|"yes"| E2
  S5 -->|"no"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 --> E3
  click S3 href "check-the-placement-and-version-of-a-create.md"
  click S4 href "create-a-backend.md"
  click S7 href "run-the-hooks-of-a-backend-or-tenant.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E2,E3 ok
  class E1,E4 err
  class S3,S4,S7 link
```

Links in the diagram: [Check the placement and API version of a create](check-the-placement-and-version-of-a-create.md), [Create a backend](create-a-backend.md), [Run the hooks of a backend or tenant](run-the-hooks-of-a-backend-or-tenant.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | The catalogue of this process has no app of that id. | 422: `The deployment's catalogue (this process) has no app "<id>".` | [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "a backend name is unique, a placement and an app must exist" |
| E2 | `ok` | The command id already has a receipt and the create replays it. | 200 with `id` and `replayed` true. No hook runs. | [core-control-secrets.test.ts](../../packages/testing/test/kernel/core-control-secrets.test.ts): "the replay seals nothing again, the fingerprint is stable and keyed, and the event digest is too" |
| E3 | `ok` | The backend is created and resolves. | 200 with `id`. The `onBackendCreated` hooks have run, and a hook that failed is logged, never raised. | [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "an operator creates a backend and a tenant in process and the fixture command runs in the new tenant at once"; [hook-gates.test.ts](../../packages/testing/test/kernel/hook-gates.test.ts): "the creation of a backend runs it while the kill switch is open and refuses it while it is closed" |
| E4 | `core.internal` | The row is written but the directory, the placement or the app cannot find it. | 500: `A backend was created but does not resolve.` | none |
| E5 | `passed through` | The check of the placement or version, or the create itself, throws. | The error of that part, unchanged. A name that is taken answers `core.conflict`. | [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "a backend name is unique, a placement and an app must exist" |

<!-- src: packages/core/src/runtime/create-control-path.ts:157-162, packages/core/src/runtime/create-control-path.ts:165-182, packages/core/src/runtime/create-control-path.ts:183-204, packages/core/src/runtime/create-control-path.ts:185-187, packages/testing/test/kernel/runtime-boot.test.ts:33, packages/testing/test/kernel/runtime-boot.test.ts:93, packages/testing/test/kernel/core-control-secrets.test.ts:48, packages/testing/test/kernel/hook-gates.test.ts:116 -->

## Steps

- **S1** A live receipt for the command id (not yet expired) skips the checks of S2 and S3. The create then only replays.
- **S2** The catalogue is the list of apps this process serves, not the deployment's whole list.
- **S3** The placement must host the app, and a named API version must be one of the app's.
- **S4** The create checks the configuration, seals the secrets and writes the row. For every new backend it passes a quota checker that reads the dimension and limit against the app's declarations and the deployment's queues.
- **S5** After every create the directory cache is invalidated, so the new backend resolves at once. A replay returns here.
- **S6** The row is read back through the directory. The placement's connection and the app must exist too.
- **S7** The hooks run in the backend's own scope, with the backend's stored configuration over its defaults.

<!-- src: packages/core/src/runtime/create-control-path.ts:72-79, packages/core/src/runtime/create-control-path.ts:155-164, packages/core/src/runtime/create-control-path.ts:165-181, packages/core/src/runtime/create-control-path.ts:181-187, packages/core/src/runtime/create-control-path.ts:188-203 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/runtime/create-control-path.ts:153-205 -->

## Where to go next

- [Check the placement and API version of a create](check-the-placement-and-version-of-a-create.md): the checks of S3.
- [Create a backend](create-a-backend.md): the checks of the configuration and the write.
- [Run the hooks of a backend or tenant](run-the-hooks-of-a-backend-or-tenant.md): what runs after the create.
- [Create a tenant in the runtime](create-a-tenant-in-the-runtime.md): the same path for a tenant.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
