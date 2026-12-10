# Count API version usage

<!-- page: template=flow-page/1 head=a1eff492 -->

Every admitted call is counted per API version in a buffer; a service writes the buffered counts to the control store each minute.

<!-- src: packages/core/src/api-versions/count-api-usage.ts:6-31, packages/core/src/control/create-control-api-usage.ts:19-60, packages/core/src/api-versions/flush-usage.ts:8-56 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Life of an action call](life-of-an-action-call.md), [Admit and check an action call](admit-and-check-an-action-call.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; counting never refuses a call, so this page shows only what happens to the counts.

## Diagram

```mermaid
flowchart TD
  START(["A call is admitted"])
  S1{"Usage kept, no dry run, no job?"}
  S2["Buffer the version total"]
  S3{"Action deprecated and in force?"}
  S4["Buffer the action's count"]
  S5["Wait for the next flush"]
  S6{"Buffer empty?"}
  S7["Write the counts in chunks"]
  S8{"Write failed?"}
  S9["Put the counts back"]
  E1(["E1: continues"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: passed through"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> S5
  S5 --> S6
  S6 -->|"yes"| E2
  S6 -->|"no"| S7
  S7 --> S8
  S8 -->|"no"| E3
  S8 -->|"yes"| S9
  S9 --> E4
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
| E1 | `continues` | Usage is not kept, the call is a dry run, or a job carries it. | Nothing is counted; the call goes on to the next admission check. | [count-api-usage.test.ts](../../packages/core/src/api-versions/count-api-usage.test.ts): "records nothing for a dry run, a job carrier or an invoker without apiUsage" |
| E2 | `ok` | A flush finds the buffer empty. | The flush answers 0 rows and writes nothing. | [count-api-usage.test.ts](../../packages/core/src/api-versions/count-api-usage.test.ts): "records nothing for a dry run, a job carrier or an invoker without apiUsage" |
| E3 | `ok` | The store takes every chunk. | The flush answers the number of rows written; the buffer is empty. | [count-api-usage.test.ts](../../packages/core/src/api-versions/count-api-usage.test.ts): "records the version total, and the head ref of a deprecated action" |
| E4 | `passed through` | The store refuses a chunk. | The store's error is raised again; the service logs a warning with its code and the next flush retries the counts. | [flush-usage.test.ts](../../packages/core/src/api-versions/flush-usage.test.ts): "a failed flush keeps its counts for the next one and is logged with its code" |

<!-- src: packages/core/src/api-versions/count-api-usage.ts:7-11, packages/core/src/control/create-control-api-usage.ts:39-54, packages/core/src/api-versions/flush-usage.ts:19-26, packages/core/src/api-versions/count-api-usage.test.ts:116, packages/core/src/api-versions/count-api-usage.test.ts:94, packages/core/src/api-versions/flush-usage.test.ts:84 -->

## Steps

- **S1** Counting is off for an invoker started without `apiUsage`, for a dry run and for a call a job carries.
- **S2** One count under the key day (UTC), backend, tenant, API version, transport and an empty item. A tenant scope counts under its tenant; a backend scope under its backend as both ids; the deployment scope under the deployment id.
- **S3** A deprecation is in force from the UTC day of its `at`, or from its declaration when it has no `at`.
- **S4** One more count under the same key with the head reference of the action as the item. No address and no principal id is kept.
- **S5** The buffer holds one number per key in memory, no I/O. A failure while counting is logged as a warning and never reaches the call. The service `core.apiUsage` flushes every 60000 ms of the runtime clock, and once more when it stops, within the stop deadline.
- **S6** A flush drains the buffer in key order; an empty buffer writes nothing.
- **S7** The rows are written to the deployment-scope store in chunks of 1000.
- **S8** A failed write rethrows after the restore of S9.
- **S9** The drained counts merge back into the buffer, so no count is lost.

<!-- src: packages/core/src/api-versions/count-api-usage.ts:7-30, packages/core/src/control/control-api-usage.ts:4-20, packages/core/src/control/create-control-api-usage.ts:11-54, packages/core/src/api-versions/usage-buffer.ts:5-51, packages/core/src/api-versions/deprecated-from.ts:3-12, packages/core/src/api-versions/flush-usage.ts:6-55 -->

## Settings and limits

- The flush runs every `60000` ms of the runtime clock.
- At most `1000` rows per write to the store.

<!-- src: packages/core/src/api-versions/flush-usage.ts:6, packages/core/src/control/create-control-api-usage.ts:11 -->

## Where to go next

- [Admit and check an action call](admit-and-check-an-action-call.md): the step that counts the call.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
