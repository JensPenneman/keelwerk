# Record a retention run

<!-- page: template=flow-page/1 head=a1eff492 -->

The control store records one row for each namespace's share of one retention pass, and lists the runs of a scope, newest first.

<!-- src: packages/core/src/control/control-retention.ts:4-10, packages/core/src/control/create-control-retention.ts:8-28, packages/core/src/control/retention-run.ts:56-88 -->

Reached from: [Run retention and re-enqueue unsettled effects](run-retention-and-reenqueue-effects.md), [Assemble the control store](assemble-the-control-store.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller records or lists runs"])
  S1{"The control adapter has a run store?"}
  S2{"The call records a run?"}
  S3["Append the run in a writing unit"]
  S4["Read the scope's runs in a read-only unit"]
  E1(["E1: core.unsupported 422"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S4
  S3 --> E2
  S4 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unsupported` | The unit of the control adapter carries no retention run store. | 422: "The control adapter has no retention run store." | [retention-run-cases.ts](../../packages/testing/src/conformance/adapter/retention-run-cases.ts): "only deployment-scope units carry the store" |
| E2 | `ok` | The run is appended. | The call answers nothing; the row is final once written. | [retention-run-cases.ts](../../packages/testing/src/conformance/adapter/retention-run-cases.ts): "an appended run lists back as written" |
| E3 | `ok` | The scope's runs are read. | The runs of the scope, newest first. | [retention-run-cases.ts](../../packages/testing/src/conformance/adapter/retention-run-cases.ts): "a row with no namespace, no outcome and no error reads back with null, never with the text null or a failure" |

<!-- src: packages/core/src/control/create-control-retention.ts:8-13, packages/core/src/control/create-control-retention.ts:21-27, packages/core/src/control/control-retention.ts:6-9, packages/testing/src/conformance/adapter/retention-run-cases.ts:182, packages/testing/src/conformance/adapter/retention-run-cases.ts:89, packages/testing/src/conformance/adapter/retention-run-cases.ts:114 -->

## Steps

- **S1** Each call runs in its own deployment-scope unit of the control namespace. The store is `kw_retention_runs`, append only.
- **S2** A row holds a UUIDv7 `runId`, the start and end instants, the `namespaceId`, the backend id (the deployment id for the deployment scope), the tenant id (null unless a tenant), the `outcome`, the `error`, the `rule`, `removed` and `horizons`.
- **S3** A scope served from two namespaces gives two rows. `outcome` is `complete` or `failed`; `error` holds the kind and code, never the message.
- **S4** `removed` counts what the pass removed by buffer: transient records, receipts and the value keys of their outcomes, job history, stream tickets and stream records by stream. The deployment scope has no ticket buffer. A `horizons` member is present only for a buffer that drained. An absent member is no horizon.

<!-- src: packages/core/src/control/create-control-retention.ts:15-27, packages/core/src/control/retention-run.ts:56-88, packages/core/src/control/retention-run.ts:18-54, packages/core/src/control/retention-run.ts:6-16 -->

## Settings and limits

The rules a run records are of these kinds: `transientRecords`, `receipts`, `jobHistory`, `streamTickets` and `streamRecords`.

<!-- src: packages/core/src/control/retention-run.ts:6-16 -->

## Where to go next

- [Run retention and re-enqueue unsettled effects](run-retention-and-reenqueue-effects.md): the other control flow of a restore.
- [Assemble the control store](assemble-the-control-store.md): where the retention store sits.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
