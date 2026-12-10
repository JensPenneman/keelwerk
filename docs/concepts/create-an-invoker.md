# Create an invoker

<!-- page: template=flow-page/1 head=a1eff492 -->

A runtime builds the invoker, the one entry point for calls, from its options; it refuses a deployment it cannot run and answers `open`, `invoke` and `subscribe`.

<!-- src: packages/core/src/invoker/create-invoker.ts:201-264, packages/core/src/invoker/invoker-env.ts:59-84 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A runtime builds the invoker"])
  S1{"Options hold the core app?"}
  S2{"A tenant resolver is scopeKey?"}
  S3["Fill the defaults and caches"]
  S4{"Environment is development?"}
  S5["Make a boot nonce"]
  S6["Wire open, invoke and subscribe"]
  E1(["E1: core.internal"])
  E2(["E2: core.internal"])
  E3(["E3: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S6
  S6 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The `apps` option has no app with the id `core`. | `createInvoker` throws a `KeelwerkError`: "The invoker needs the "core" app: deployment-level actions and the operator run in it." No HTTP answer. | [create-invoker.test.ts](../../packages/core/src/invoker/create-invoker.test.ts): "refuses a deployment without the core app" |
| E2 | `core.internal` | A tenant resolver in `tenantResolution` has the kind `scopeKey`. | `createInvoker` throws a `KeelwerkError` whose details hold the code `scopeDirectoryUnavailable`. No HTTP answer. | [create-invoker.test.ts](../../packages/core/src/invoker/create-invoker.test.ts): "refuses the scopeKey resolver with the named problem" |
| E3 | `ok` | Every check passes. | An invoker with `open`, `invoke` and `subscribe`. No HTTP answer. | [create-invoker.test.ts](../../packages/core/src/invoker/create-invoker.test.ts): "accepts the path resolver"; [create-invoker-boot-nonce.test.ts](../../packages/core/src/invoker/create-invoker-boot-nonce.test.ts): "a test or production invoker hands none" |

<!-- src: packages/core/src/invoker/invoker-env.ts:59-66, packages/core/src/invoker/invoker-env.ts:25-35, packages/core/src/invoker/create-invoker.ts:201-264, packages/core/src/invoker/create-invoker.test.ts:115, packages/core/src/invoker/create-invoker.test.ts:123, packages/core/src/invoker/create-invoker.test.ts:131, packages/core/src/invoker/create-invoker-boot-nonce.test.ts:47 -->

## Steps

- **S1** The `apps` option maps an app id to its registry and head API version. The app `core` serves deployment-level actions and the operator.
- **S2** `tenantResolution` is the ordered list that finds a tenant from a request. `hostname`, `header` and `path` (`/t/<tenant TypeID>`) run; `scopeKey` is refused.
- **S3** The invoker keeps one environment for every stage: the options, a registry of the sessions it made, a tracer, a flag counter, and caches filled on first use.
- **S4** Only a development runtime gets a boot nonce. Test and production keep it empty.
- **S5** The boot nonce is a random text, made once for each invoker. Every command the invoker runs receives it, so a cache of derived data lives for one run.
- **S6** `open` opens a session, `invoke` runs one action call, `subscribe` streams. Each call to `invoke` starts a span `keelwerk.invoke` and reports one decision to `onDecision`.

<!-- src: packages/core/src/invoker/invoker-app.ts:6-17, packages/core/src/invoker/invoker-env.ts:59-84, packages/core/src/invoker/invoker-options.ts:28, packages/core/src/invoker/invoker-env.ts:40-48, packages/core/src/invoker/stages/execute.ts:90, packages/core/src/invoker/create-invoker.ts:201-264 -->

## Settings and limits

- `tenantResolution`: option, ordered list of `hostname`, `header` or `path`; default `[{ kind: 'hostname' }]`.
- `build`: option, an `id` and a `revision` recorded on the jobs the invoker enqueues; default `{ id: 'development', revision: 1 }`.
- `epochOf`: option, the epoch of a scope in every state token; default 0 for every scope.
- `tracer` and `meter`: options; default the global tracer and meter.
- `environment`: option, decides the boot nonce and how a row outside the plan and an undeclared exception are handled.

<!-- src: packages/core/src/invoker/invoker-env.ts:69, packages/core/src/invoker/invoker-options.ts:36-38, packages/core/src/invoker/invoker-options.ts:49-50, packages/core/src/invoker/create-invoker.ts:67, packages/core/src/invoker/invoker-options.ts:51-52, packages/core/src/invoker/invoker-options.ts:45-48, packages/core/src/invoker/invoker-options.ts:71-72, packages/core/src/invoker/invoker-env.ts:80 -->

## Where to go next

- [Life of an action call](life-of-an-action-call.md): what `invoke` runs, stage by stage.
- [Start the session of a call](start-the-session-of-a-call.md): what `open` does.
- [Route a subscribe to a live plan](route-a-subscribe-to-a-live-plan.md): what `subscribe` does.
- [Find the session and scope of a call](find-the-session-and-scope-of-a-call.md): how the invoker knows its sessions.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
