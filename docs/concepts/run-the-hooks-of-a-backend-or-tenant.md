# Run the hooks of a backend or tenant

<!-- page: template=flow-page/1 head=a1eff492 -->

The runtime runs the lifecycle hooks of one kind in the order of their ids, each in a unit of its own, and returns the ids of the hooks that failed.

<!-- src: packages/core/src/control/run-tenant-hooks.ts:48-54 -->

Reached from: [Create a backend in the runtime](create-a-backend-in-the-runtime.md), [Rerun the hooks of a tenant](rerun-the-hooks-of-a-tenant.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime runs the hooks of one kind"])
  S1{"The app has a hook of this kind to run?"}
  S2["Take the next hook in id order"]
  S3["Build the flag snapshot for the hook"]
  S4{"A rerun at tenant level?"}
  S5["Cancel the queued job of the hook"]
  S6{"The hook decides in its own unit?"}
  S7["Log the failure and record hookFailed"]
  S8{"A rerun at tenant level?"}
  S9["Record hookCompleted"]
  S10{"More hooks to run?"}
  S11{"Any hook failed?"}
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  E3(["E3: done"])
  E4(["E4: passed through"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"throws"| E4
  S3 --> S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 -->|"throws"| E4
  S5 --> S6
  S6 -->|"no"| S7
  S6 -->|"yes"| S8
  S7 --> S10
  S8 -->|"yes"| S9
  S8 -->|"no"| S10
  S9 --> S10
  S10 -->|"yes"| S2
  S10 -->|"no"| S11
  S11 -->|"no"| E2
  S11 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E4 neutral
  class E2,E3 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `nothing to do` | No hook of the kind exists in the app, or none is in the `only` set. | No HTTP answer. An empty list of failed ids. | none |
| E2 | `done` | Every hook decided without an error. | No HTTP answer. An empty list of failed ids. | [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "onTenantCreated decides in a tenant unit of its own right after the creating unit commits" |
| E3 | `done` | At least one hook failed; the others still ran. | No HTTP answer. The ids of the failed hooks. A tenant hook leaves `core.tenant.hookFailed` on the tenant's stream; the tenant stays created. | [core-tenant-actions.test.ts](../../packages/testing/test/kernel/core-tenant-actions.test.ts): "a failed hook is recorded as core.tenant.hookFailed and the tenant stays created" |
| E4 | `passed through` | The flag snapshot, the quota cache or the cancel of the queued job throws. | The error, unchanged; the hooks after it do not run. | none |

<!-- src: packages/core/src/control/run-tenant-hooks.ts:57-62, packages/core/src/control/run-tenant-hooks.ts:63-128, packages/testing/test/kernel/runtime-boot.test.ts:219, packages/testing/test/kernel/core-tenant-actions.test.ts:135 -->

## Steps

- **S1** The hooks are those of the registry with the kind asked for (`onBackendCreated` or `onTenantCreated`), optionally limited to the ids of `only`.
- **S2** The hooks run one after the other, sorted by id.
- **S3** Each hook runs as the service principal of its module, in the scope its name says, with its own flag snapshot, so a closed kill switch refuses the hook.
- **S4** Only a rerun of a tenant hook goes on to cancel the queued job; the first run of the hooks does not.
- **S5** A rerun first cancels the job the creation queued for the hook, a running attempt included, so the hook never runs twice.
- **S6** The hook decides as a command in a unit of its own, after the unit that created the row has committed. It gets the module configuration of the backend.
- **S7** The failure is logged. For a tenant hook the event `core.tenant.hookFailed` is recorded; a backend hook has no stream to record it on, so only the log shows it.
- **S8** Only a rerun of a hook with a tenant row records completion; the first run records nothing for a hook that succeeds.
- **S9** A rerun that succeeds records `core.tenant.hookCompleted`, so `keelwerk doctor` stops listing the hook.

<!-- src: packages/core/src/control/run-tenant-hooks.ts:57-60, packages/core/src/control/run-tenant-hooks.ts:63-81, packages/core/src/control/run-tenant-hooks.ts:82-88, packages/core/src/control/run-tenant-hooks.ts:89-123, packages/core/src/control/run-tenant-hooks.ts:19-24, packages/core/src/control/record-hook-event.ts:9-25, packages/testing/test/kernel/hook-gates.test.ts:116 -->

## Settings and limits

- The quota cache is asked once before the hooks, so what a hook enqueues takes its lane's limits.

<!-- src: packages/core/src/control/run-tenant-hooks.ts:61, packages/core/src/control/run-tenant-hooks.ts:42 -->

## Where to go next

- [Create a backend in the runtime](create-a-backend-in-the-runtime.md): runs the `onBackendCreated` hooks after a create.
- [Rerun the hooks of a tenant](rerun-the-hooks-of-a-tenant.md): runs the failed `onTenantCreated` hooks again.
- [Enqueue the hooks of a tenant](enqueue-the-hooks-of-a-tenant.md): how the first run of a tenant's hooks starts.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
