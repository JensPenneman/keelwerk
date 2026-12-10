# Rerun the hooks of a tenant

<!-- page: template=flow-page/1 head=a1eff492 -->

`rerunTenantHooks` runs again the `onTenantCreated` hooks of a tenant whose latest outcome is a failure, and answers the ids that fail again.

<!-- src: packages/core/src/runtime/runtime-control.ts:21-27, packages/core/src/runtime/create-runtime-control.ts:50-96 -->

Reached from: [Run the hooks of a backend or tenant](run-the-hooks-of-a-backend-or-tenant.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator reruns the hooks of a tenant"])
  S1{"The tenant, its backend, its app and its placement resolve?"}
  S2["Read the tenant stream"]
  S3["Keep the hooks whose latest outcome is hookFailed"]
  S4[["Run the hooks of a backend or tenant"]]
  E1(["E1: core.not_found 404"])
  E2(["E2: done"])
  E3(["E3: passed through"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 --> S4
  S4 -->|"returns"| E2
  S4 -->|"throws"| E3
  click S4 href "run-the-hooks-of-a-backend-or-tenant.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E2 ok
  class E1 err
  class S4 link
```

Links in the diagram: [Run the hooks of a backend or tenant](run-the-hooks-of-a-backend-or-tenant.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.not_found` | The tenant, its backend, its served app or its placement connection is missing. | 404: `The tenant <id> does not resolve.` | none |
| E2 | `done` | The hooks ran. | The ids of the hooks that failed again; an empty list when none failed or none was due. | [operator-host-and-hooks.test.ts](../../packages/testing/test/kernel/operator-host-and-hooks.test.ts): "reruns only the hooks whose latest outcome is a failure" |
| E3 | `passed through` | The run of the hooks throws. | The error, unchanged. | none |

<!-- src: packages/core/src/runtime/create-runtime-control.ts:55-62, packages/core/src/runtime/create-runtime-control.ts:63-95, packages/testing/test/kernel/operator-host-and-hooks.test.ts:38 -->

## Steps

- **S1** The tenant row comes from the directory; the backend and the app follow from it. The placement is the tenant's own, or the backend's.
- **S2** The events of the tenant's stream are read from the control store.
- **S3** For each hook the latest of `core.tenant.hookFailed` and `core.tenant.hookCompleted` counts. Only a hook whose latest event is a failure runs again.
- **S4** The run is a rerun: it cancels the queued job of each hook first, and records `hookCompleted` for a hook that succeeds.

<!-- src: packages/core/src/runtime/create-runtime-control.ts:51-54, packages/core/src/runtime/create-runtime-control.ts:63-78, packages/core/src/runtime/create-runtime-control.ts:79-95, packages/core/src/control/run-tenant-hooks.ts:82-88, packages/core/src/control/run-tenant-hooks.ts:124-126 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/runtime/create-runtime-control.ts:50-96 -->

## Where to go next

- [Run the hooks of a backend or tenant](run-the-hooks-of-a-backend-or-tenant.md): the run itself.
- [Enqueue the hooks of a tenant](enqueue-the-hooks-of-a-tenant.md): how the first run starts.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
