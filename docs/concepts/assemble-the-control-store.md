# Assemble the control store

<!-- page: template=flow-page/1 head=a1eff492 -->

`createControlStore` builds the control store over a connected adapter: the one place the core's backend, tenant, domain, placement, namespace and process rows live.

<!-- src: packages/core/src/control/create-control-store.ts:36-80, packages/core/src/control/control-store.ts:22-27 -->

Reached from: [Create a backend](create-a-backend.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime calls createControlStore"])
  S1["Build the flag, quota and usage stores"]
  S2["Build the ledger, retention, mark and pause stores"]
  S3["Start an empty epoch cache"]
  E1(["E1: ok"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The options are given. | The control store, in which each store makes its own deployment-scope unit per call. | none |

<!-- src: packages/core/src/control/create-control-store.ts:37-80, packages/core/src/control/control-store.ts:28-72 -->

## Steps

- **S1** `flags` and `quotas` read the `core.flag` and `core.quota` rows; `apiUsage` holds this process's request counts. All three work in the deployment namespace.
- **S2** `ledger` holds erasure and key tombstone records, `retention` the runs of the retention worker, `identities` the namespace identities and `marks` the scope marks. `pauses` lists, stores and removes the queue pauses of [Pause a queue](pause-a-queue.md); each call opens its own deployment-scope unit and ends `core.unsupported` when the adapter has no pauses.
- **S3** `epochOf(scope)` reads the epoch cache by the id of the deployment, backend or tenant, and answers 0 for a scope no restore has moved. `read` runs a read-only unit; `writeLeases` runs a writing unit with the lease store. `entity(ref)` answers the descriptor of a core entity and throws `core.internal` (`The registry has no entity <ref>.`) when the registry lacks it.


<!-- src: packages/core/src/control/create-control-store.ts:51-79, packages/core/src/control/control-store.ts:45-71, packages/core/src/control/create-control-store.ts:65, packages/core/src/control/control-store.ts:57-58, packages/core/src/control/create-control-pauses.ts:7-29 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/control/create-control-store.ts:21-34 -->

## Where to go next

- [Create a backend](create-a-backend.md): the create that works on the store.
- [Run a control command](run-a-control-command.md): how the runtime writes the store.
- [Pause a queue](pause-a-queue.md): the commands that write the pauses.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
