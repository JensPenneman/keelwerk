# Locate the hook of a hook job

<!-- page: template=flow-page/1 head=a1eff492 -->

A worker that runs a hook job asks the registry for the hook the job names, and turns it into the command the job decides as.

<!-- src: packages/core/src/control/hook-job-action.ts:7-26, packages/core/src/invoker/create-invoker.ts:91-95 -->

Reached from: [Enqueue the hooks of a tenant](enqueue-the-hooks-of-a-tenant.md), [Life of an action call](life-of-an-action-call.md).

## Diagram

```mermaid
flowchart TD
  START(["The invoker takes a call that comes from a hook job"])
  S1{"The registry has a hook with this id?"}
  S2{"The hook's unit is the level of the scope?"}
  S3["Build the command of the hook"]
  E1(["E1: core.not_implemented 501"])
  E2(["E2: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2 neutral
  class E1 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.not_implemented` | The id is no hook of the registry, or the hook runs at another level than the scope of the job (a backend hook in a tenant scope). | 501: `"<id>" is not a lifecycle hook of this app at this level.` | [hook-job-action.test.ts](../../packages/core/src/control/hook-job-action.test.ts): "is not_implemented for an unknown ref and for a backend hook in a tenant scope" |
| E2 | `continues` | The hook is found at the right level. | No answer is sent here; the call goes on with the command of the hook. | [hook-job-action.test.ts](../../packages/core/src/control/hook-job-action.test.ts): "is the hook as a module command of its unit, taking the payload" |

<!-- src: packages/core/src/control/hook-job-action.ts:17-25, packages/core/src/control/hook-job-action.test.ts:30, packages/core/src/control/hook-job-action.test.ts:47 -->

## Steps

- **S1** The lookup is by the hook's id in the registry. A job marked as a hook job takes this route instead of the lookup of visible actions.
- **S2** The hook's unit must be the level of the scope the job runs in; a backend hook in a tenant scope is refused.
- **S3** The command has the hook's id as ref and the hook's module. It runs at the hook's level, is gated by the rules and takes the payload `id` and `name`. Its handler is the hook's `react` function.

<!-- src: packages/core/src/invoker/create-invoker.ts:91-95, packages/core/src/control/hook-action-of.ts:8-34, packages/core/src/control/hook-payload-shape.ts:6-9 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/control/hook-job-action.ts:11-26 -->

## Where to go next

- [Enqueue the hooks of a tenant](enqueue-the-hooks-of-a-tenant.md): how the job is queued.
- [Life of an action call](life-of-an-action-call.md): the steps every call passes.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
