# Open the resolver kit

<!-- page: template=flow-page/1 head=a1eff492 -->

Principal resolvers and enrichers run inside one read-only unit of the resolved scope, and the kit gives them their fills and their answers.

<!-- src: packages/core/src/invoker/edge/with-resolver-kit.ts:39-47, packages/core/src/invoker/edge/resolver-kit.ts:3-12 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Resolve the principal of an app call](resolve-the-principal-of-an-app-call.md), [Run the principal resolvers](run-the-principal-resolvers.md), [Run the principal enrichers](run-the-principal-enrichers.md).

## Diagram

```mermaid
flowchart TD
  START(["The open needs a resolver kit"])
  S1["Open a read-only unit of the scope"]
  S2["Build the kit for the unit"]
  S3["Run the caller's function"]
  S4{"Unit or function failed?"}
  E1(["E1: continues"])
  E2(["E2: passed through"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 -->|"no"| E1
  S4 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The function the caller handed over finishes. | No answer is sent here; the caller gets the result of its function. | `packages/core/src/invoker/edge/with-resolver-kit.ts:140` |
| E2 | `passed through` | The unit cannot open, or the function throws. | The error, unchanged. | [with-resolver-kit.ts](../../packages/core/src/invoker/edge/with-resolver-kit.ts):52-137 |

<!-- src: packages/core/src/invoker/edge/with-resolver-kit.ts:140, packages/core/src/invoker/edge/with-resolver-kit.ts:54-57 -->

## Steps

- **S1** The unit opens read-only on the scope's namespace. It is the only unit a resolver or an enricher sees, and nothing is written in it.
- **S2** The kit has two members. `fills(point, principal)` lists the values the modules filled into an extension point of the core, in fill order, as `{ module, value }`. A fill that needs its module's context is built with it, and a list value is flattened. A principal resolver built this way is an `internal` error unless an entity names it as its `principal` or it says `rows: null`. The other member, `drive(generator, module, principal)`, runs a generator of a resolver or enricher. Its loads are answered with the authority of `module`, its flags are empty, and nothing it records is kept. When the store allows several processes, a load in another scope opens its own read-only unit; otherwise it nests in the open one.
- **S3** The function of the caller runs with the kit.
- **S4** An error of the unit or of the function reaches the caller; otherwise the result of the function is the result of the kit.

<!-- src: packages/core/src/invoker/edge/with-resolver-kit.ts:39-43, packages/core/src/invoker/edge/with-resolver-kit.ts:52-70, packages/core/src/invoker/edge/with-resolver-kit.ts:101-118, packages/core/src/invoker/edge/with-resolver-kit.ts:119-138, packages/core/src/invoker/edge/with-resolver-kit.ts:140 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/edge/with-resolver-kit.ts:44-144 -->

## Where to go next

- [Run the principal resolvers](run-the-principal-resolvers.md): the resolvers that run in the kit.
- [Run the principal enrichers](run-the-principal-enrichers.md): the enrichers that run in the kit.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
