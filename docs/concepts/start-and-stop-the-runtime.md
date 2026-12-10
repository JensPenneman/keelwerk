# Start and stop the runtime

<!-- page: template=flow-page/1 head=a1eff492 -->

A process calls `startRuntime` to open its phases in order and receive the running `Runtime`, whose `stop` call closes them again.

<!-- src: packages/core/src/runtime/start-runtime.ts:45-54, packages/core/src/runtime/start-runtime.ts:245-289 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A process calls startRuntime"])
  S1{"Telemetry setting valid?"}
  S2{"Compose and setup pass?"}
  S3{"Connect passes?"}
  S4{"Migrate and restore check pass?"}
  S5{"Control store answers the flag load?"}
  S6{"Start, anchors, listen and ready pass?"}
  S7["Return the running Runtime"]
  E1(["E1: core.validation"])
  E2(["E2: passed through"])
  E3(["E3: passed through"])
  E4(["E4: core.unavailable"])
  E5(["E5: passed through"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E5
  S4 -->|"yes"| S5
  S5 -->|"signal aborted"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6 ok
  class E1,E2,E3,E4,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | `telemetry.otlp` is not a string or `env(...)`, not a URL, or not http or https. | No HTTP answer. `startRuntime` rejects; nothing is open, so nothing closes. | [register-telemetry.test.ts](../../packages/core/src/runtime/register-telemetry.test.ts): "a value that is neither a URL nor env() is refused with validation" |
| E2 | `passed through` | The compose or setup phase refuses an app, an app list, an extension point with fewer fillers than it needs, a missing contract or a transport problem. | No HTTP answer. `startRuntime` rejects with that error; nothing is open. | [runtime-boot-refusals.test.ts](../../packages/testing/test/kernel/runtime-boot-refusals.test.ts): "a required deployment contract nobody provides is missingInfrastructure"; [cardinality.test.ts](../../packages/core/test/registry/cardinality.test.ts): "a single point without min needs a filler at boot; one declared with min 0 boots empty" |
| E3 | `passed through` | The connect phase fails, such as an adapter nobody lists or a second process on an in-memory placement. | No HTTP answer. `startRuntime` rejects with that error; the connect phase closes what it opened. | [runtime-boot-refusals.test.ts](../../packages/testing/test/kernel/runtime-boot-refusals.test.ts): "a data adapter nobody lists is refused before anything opens"; "an in-memory placement refuses a second process" |
| E4 | `core.unavailable` | `options.signal` aborts while the control store stays unreachable for the first flag load. | No HTTP answer. `startRuntime` rejects with `core.unavailable`; the cleanup of E5 runs first. | `packages/core/src/runtime/connect-while-unavailable.ts:67` |
| E5 | `passed through` | Migrate, the quota cache, the restore check, start, anchoring, listen or the ready mark fails. | No HTTP answer. The process is marked `stopped`, the pool and adapters close, and the error is rethrown. | [runtime-boot-refusals.test.ts](../../packages/testing/test/kernel/runtime-boot-refusals.test.ts): "development applies the pending files, production accepts the same history and refuses a drifted one" |
| E6 | `ok` | Every phase passes and the process row reads `ready`. | No HTTP answer. The `Runtime`: `invoker`, `outOfService`, `surface`, `registry`, `control`, `stop`, and `host` and `port` when listening. | [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "compose, setup, connect, migrate, start, listen, then stop" |

<!-- src: packages/core/src/runtime/register-telemetry.ts:30-55, packages/core/src/runtime/start-runtime.ts:59-79, packages/core/src/runtime/connect-phase.ts:317-320, packages/core/src/runtime/start-runtime.ts:82-100, packages/core/src/runtime/start-runtime.ts:128-131, packages/core/src/runtime/start-runtime.ts:290-299, packages/core/src/runtime/start-runtime.ts:245-289, packages/core/src/runtime/register-telemetry.test.ts:86, packages/testing/test/kernel/runtime-boot-refusals.test.ts:20, packages/testing/test/kernel/runtime-boot-refusals.test.ts:46, packages/testing/test/kernel/runtime-boot-refusals.test.ts:83, packages/testing/test/kernel/runtime-boot-refusals.test.ts:136, packages/testing/test/kernel/runtime-boot.test.ts:176, packages/core/src/runtime/connect-while-unavailable.ts:67, packages/core/src/runtime/compose-phase.ts:59-69, packages/core/src/registry/check-extension-cardinality.ts:11-30, packages/core/test/registry/cardinality.test.ts:55 -->

## Steps

- **S1** `registerTelemetry` reads `telemetry.otlp` of the deployment. When it is empty or its variable is unset, nothing is exported and the start goes on.
- **S2** `composePhase` checks the apps and the `options.apps` list. It refuses an app that did not compose, then judges each extension point on the fills of the registry the process serves: fewer fillers than its `min`, or none for a `single` point without a default and without `min`, is `emptyExtensionPoints`. It then checks the contracts the apps require. `setupPhase` derives each app's surface and asks each transport to check it.
- **S3** `connectPhase` opens the control store, the placements and the key service, checks the control namespace and registers the process.
- **S4** The migrate phase applies pending migration files in development and refuses a drifted history in production. The quota cache and the restore check follow.
- **S5** `connectWhileUnavailable` retries the first load of the flag rows while the store answers `core.unavailable`. It stops when `options.signal` aborts, and it also ends at once, rethrowing the error, on any failure other than `core.unavailable`.
- **S6** `startPhase` starts the runtime services, `startAnchoring` follows, `listenPhase` runs when `options.listen` is set, and the process row becomes `ready`.
- **S7** `Runtime.registry(appId)` throws `AppNotServedError` for an app the process does not serve. `Runtime.stop` runs once; every further call gets the same promise.

<!-- src: packages/core/src/runtime/register-telemetry.ts:25-45, packages/core/src/runtime/start-runtime.ts:66-68, packages/core/src/runtime/connect-phase.ts:108-296, packages/core/src/runtime/start-runtime.ts:84-100, packages/core/src/runtime/prepare-namespace.ts:34-41, packages/core/src/runtime/start-runtime.ts:128-131, packages/core/src/runtime/connect-while-unavailable.ts:57-78, packages/core/src/runtime/compose-phase.ts:59-69, packages/core/src/runtime/start-runtime.ts:192-242, packages/core/src/runtime/start-runtime.ts:249-252, packages/core/src/runtime/start-runtime.ts:268-288 -->

## Settings and limits

- `options.listen`: when it is `false`, the listen phase is skipped and the `Runtime` has no `host` or `port`.
- `options.environment`: the environment; absent, `NODE_ENV` of `options.env` decides, and `development` or `test` apply pending migration files, any other value reads `production`.
- `options.signal`: ends the wait for the control store; without it that wait has no end.
- `options.timers`: the timers of the listen phase; absent, live timers of the clock.
- `options.work`: the slots and capabilities of a process with the work role.

<!-- src: packages/core/src/runtime/start-runtime.ts:219-241, packages/core/src/runtime/runtime-environment.ts:9-13, packages/core/src/runtime/start-runtime.ts:56-58, packages/core/src/runtime/connect-while-unavailable.ts:57-78, packages/core/src/runtime/start-runtime.ts:231, packages/core/src/runtime/work-role.ts:34-46 -->

## Where to go next

- [Stop the runtime](stop-the-runtime.md): the order of the stop and its deadline.
- [Compute the work role](compute-the-work-role.md): the queues and capabilities a worker process takes.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
