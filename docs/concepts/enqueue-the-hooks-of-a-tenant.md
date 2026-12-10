# Enqueue the hooks of a tenant

<!-- page: template=flow-page/1 head=a1eff492 -->

After a tenant is created, one keyed job per `onTenantCreated` hook is queued in the tenant's scope, so the tenant is usable before its hooks have run.

<!-- src: packages/core/src/control/enqueue-tenant-hooks.ts:18-24, packages/core/src/control/tenant-hook-job.ts:24-32 -->

Reached from: [Create a tenant in the runtime](create-a-tenant-in-the-runtime.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime enqueues the hooks of a new tenant"])
  S1{"The app has an onTenantCreated hook?"}
  S2["Ask the quota cache for the limits"]
  S3["Queue one keyed job per hook in one unit"]
  S4{"The unit commits?"}
  S5["Log the failure and record hookFailed for every hook"]
  S6[["Locate the hook of a hook job"]]
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  E3(["E3: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S2 -->|"throws"| S5
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 --> E3
  E2 -.->|"a worker runs each job"| S6
  click S6 href "locate-the-hook-of-a-hook-job.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E2,E3 ok
  class S6 link
```

Links in the diagram: [Locate the hook of a hook job](locate-the-hook-of-a-hook-job.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `nothing to do` | The app has no `onTenantCreated` hook. | No HTTP answer. Nothing is queued. | none |
| E2 | `done` | The unit commits with one job per hook. | No HTTP answer. The jobs wait on the queue `hooks`; a worker runs each one. | [tenant-hook-jobs.test.ts](../../packages/testing/test/kernel/tenant-hook-jobs.test.ts): "the tenant is usable before its hooks ran"; [enqueue-tenant-hooks.test.ts](../../packages/core/src/control/enqueue-tenant-hooks.test.ts): "take the lane their queue has for the tenant from the limits asked for before the unit, and carry no queued cap" |
| E3 | `done` | The quota cache or the unit throws. | No HTTP answer. Every hook is logged and recorded as `core.tenant.hookFailed`; the creation is not undone and `rerunTenantHooks` runs the hooks again. | none |

<!-- src: packages/core/src/control/enqueue-tenant-hooks.ts:26-29, packages/core/src/control/enqueue-tenant-hooks.ts:30-46, packages/core/src/control/enqueue-tenant-hooks.ts:47-55, packages/testing/test/kernel/tenant-hook-jobs.test.ts:39, packages/core/src/control/enqueue-tenant-hooks.test.ts:52 -->

## Steps

- **S1** The hooks are those of the registry of kind `onTenantCreated`, sorted by id.
- **S2** The limits are asked for before the unit opens, so the jobs take the tenant's lane.
- **S3** Each job is an action job on the queue `hooks`. It runs the hook as the service principal of the hook's module, with the payload `id` and `name` of the tenant. Its command id is built from the hook and the tenant, so a repeat is one run. Its key is the hook's key, and a job with that key that already exists is kept. The default retry applies, and the dead letter names the hook.
- **S5** The failure never fails the creation.

<!-- src: packages/core/src/control/enqueue-tenant-hooks.ts:26-28, packages/core/src/control/enqueue-tenant-hooks.ts:31-33, packages/core/src/control/tenant-hook-job.ts:24-60, packages/core/src/control/hook-job-key.ts:8-10, packages/core/src/control/enqueue-tenant-hooks.ts:18-23 -->

## Settings and limits

- The queue is `hooks`; a worker must serve it.
- The job names no API version and no retry policy of its own.

<!-- src: packages/core/src/control/hook-queue.ts:2, packages/core/src/control/tenant-hook-job.ts:27-31 -->

## Where to go next

- [Locate the hook of a hook job](locate-the-hook-of-a-hook-job.md): how a worker finds the hook of a job.
- [Run the hooks of a backend or tenant](run-the-hooks-of-a-backend-or-tenant.md): the run without a queue.
- [Rerun the hooks of a tenant](rerun-the-hooks-of-a-tenant.md): the rerun of failed hooks.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
