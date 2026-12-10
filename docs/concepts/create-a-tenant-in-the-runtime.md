# Create a tenant in the runtime

<!-- page: template=flow-page/1 head=a1eff492 -->

The control path of the runtime checks the backend, the placement and the API version, creates the tenant row, makes the tenant resolve at once and queues its `onTenantCreated` hooks.

<!-- src: packages/core/src/runtime/create-control-path.ts:206-251 -->

Reached from: [Run a control command](run-a-control-command.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator or the runtime creates a tenant"])
  S1{"The command id has a live receipt?"}
  S2{"The backend exists?"}
  S3{"This process serves the backend's app?"}
  S4{"The backend is suspended?"}
  S5[["Check the placement and API version of a create"]]
  S6[["Create a tenant row"]]
  S7{"The create answered from a receipt?"}
  S8{"The tenant resolves in the directory?"}
  S9[["Enqueue the hooks of a tenant"]]
  E1(["E1: core.not_found 404"])
  E2(["E2: core.unavailable 503"])
  E3(["E3: core.validation 422"])
  E4(["E4: ok 200"])
  E5(["E5: ok 200"])
  E6(["E6: core.internal 500"])
  E7(["E7: passed through"])
  START --> S1
  S1 -->|"yes"| S6
  S1 -->|"no"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 -->|"continues"| S6
  S5 -->|"refused"| E7
  S6 -->|"throws"| E7
  S6 --> S7
  S7 -->|"yes"| E4
  S7 -->|"no"| S8
  S8 -->|"no"| E6
  S8 -->|"yes"| S9
  S9 --> E5
  click S5 href "check-the-placement-and-version-of-a-create.md"
  click S6 href "create-a-tenant-row.md"
  click S9 href "enqueue-the-hooks-of-a-tenant.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E4,E5 ok
  class E1,E2,E3,E6 err
  class S5,S6,S9 link
```

Links in the diagram: [Check the placement and API version of a create](check-the-placement-and-version-of-a-create.md), [Create a tenant row](create-a-tenant-row.md), [Enqueue the hooks of a tenant](enqueue-the-hooks-of-a-tenant.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.not_found` | No backend has the id `backendId`. | 404: `The backend <id> does not exist.` | none |
| E2 | `core.unavailable` | The backend's app is not served by this process. | 503: `App "<id>" is not served by this process.` | none |
| E3 | `core.validation` | The backend's status is `suspended`. | 422: `The backend <id> is suspended; no tenant can be created.` | none |
| E4 | `ok` | The command id already has a receipt and the create replays it. | 200 with `id` and `replayed` true. No hook is queued. | none |
| E5 | `ok` | The tenant is created and resolves. | 200 with `id`. The tenant is usable at once; its hooks run as jobs. | [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "an operator creates a backend and a tenant in process and the fixture command runs in the new tenant at once"; [tenant-hook-jobs.test.ts](../../packages/testing/test/kernel/tenant-hook-jobs.test.ts): "the tenant is usable before its hooks ran" |
| E6 | `core.internal` | The row is written but the directory, the placement or the backend cannot find it. | 500: `A tenant was created but does not resolve.` | none |
| E7 | `passed through` | The check of the placement or version, or the create itself, throws. | The error of that part, unchanged. A host name another tenant holds answers `core.conflict`. | [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "a host name another tenant holds fails the creating unit with conflict, and the first tenant keeps it" |

<!-- src: packages/core/src/runtime/create-control-path.ts:211-213, packages/core/src/runtime/create-control-path.ts:214-216, packages/core/src/runtime/create-control-path.ts:217-221, packages/core/src/runtime/create-control-path.ts:225-227, packages/core/src/runtime/create-control-path.ts:228-251, packages/core/src/runtime/create-control-path.ts:230-237, packages/testing/test/kernel/runtime-boot.test.ts:33, packages/testing/test/kernel/runtime-boot.test.ts:67, packages/testing/test/kernel/tenant-hook-jobs.test.ts:39 -->

## Steps

- **S1** A live receipt for the command id skips the checks of S2 to S5. The backend is still read, but no refusal follows from it.
- **S2** The backend is read through the directory.
- **S3** Only a process that serves the backend's app creates tenants of it.
- **S4** A suspended backend takes no new tenant.
- **S5** The placement is checked only when the tenant names one. The API version is checked when it is named.
- **S6** The tenant row and its domain rows are written in one unit.
- **S7** After every create the directory cache is invalidated. A replay returns here.
- **S8** The tenant is read back. Its placement is its own, or the backend's.
- **S9** One job per `onTenantCreated` hook is queued in the tenant's scope. A worker must serve the queue `hooks`.

<!-- src: packages/core/src/runtime/create-control-path.ts:208-224, packages/core/src/runtime/create-control-path.ts:225-227, packages/core/src/runtime/create-control-path.ts:228-237, packages/core/src/runtime/create-control-path.ts:238-249 -->

## Settings and limits

- The queue `hooks` must have a worker, or the hooks of a new tenant wait.

<!-- src: packages/core/src/runtime/create-control-path.ts:238, packages/core/src/control/hook-queue.ts:2 -->

## Where to go next

- [Check the placement and API version of a create](check-the-placement-and-version-of-a-create.md): the checks of S5.
- [Create a tenant row](create-a-tenant-row.md): the write of S6.
- [Enqueue the hooks of a tenant](enqueue-the-hooks-of-a-tenant.md): what runs after the create.
- [Create a backend in the runtime](create-a-backend-in-the-runtime.md): the same path for a backend.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
