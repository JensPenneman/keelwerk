# Retain one scope

<!-- page: template=flow-page/1 head=a1eff492 -->

The retention worker purges the expired buffers of one scope in batches and records a run that holds the counts, the horizons and the outcome.

<!-- src: packages/events/src/retention/retain-scope.ts:89-235 -->

Reached from: [Events flows](README.md), [@keelwerk/events](../../README.md), [Run a retention pass](run-a-retention-pass.md).

## Diagram

```mermaid
flowchart TD
  START(["A retention pass retains one scope"])
  S1["Purge expired receipts"]
  S2["Purge transient records and job history"]
  S3{"Scope is below deployment level?"}
  S4["Purge expired stream tickets"]
  S5["Expire the declared streams"]
  S6{"Worker halted?"}
  S7{"Anything removed or failed?"}
  S8{"A buffer failed?"}
  E1(["E1: nothing to do"])
  E2(["E2: done"])
  E3(["E3: done"])
  E4(["E4: stopped at shutdown"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> S5
  S5 --> S6
  S6 -->|"yes"| E4
  S6 -->|"no"| S7
  S7 -->|"no"| E1
  S7 -->|"yes"| S8
  S8 -->|"no"| E2
  S8 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1,E4 neutral
```

## Endings

| End | Result                | When                                                    | The caller receives                                                                                                   | Proved by                                                                                                                                                                         |
| --- | --------------------- | ------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do`       | No buffer removed a row and none failed.                | No HTTP answer. No run is recorded.                                                                                   | [retain-scope.test.ts](../../test/retention/retain-scope.test.ts): "a pass that removed nothing and failed nowhere records no run"                                                |
| E2  | `done`                | Something was removed and no buffer failed.             | No HTTP answer. A run with outcome `complete` is recorded, with counts and a horizon for each drained buffer.         | [retain-scope.test.ts](../../test/retention/retain-scope.test.ts): "every buffer that drained has its horizon, every buffer that ran its rule and its count"                      |
| E3  | `done`                | At least one buffer or declared stream failed.          | No HTTP answer. A run with outcome `failed` is recorded; its error holds the kind and code of the first failure only. | [retain-scope-failures.test.ts](../../test/retention/retain-scope-failures.test.ts): "a scope that fails before it removed anything records a failed run with kind and code only" |
| E4  | `stopped at shutdown` | The worker stops or leaves service while a buffer runs. | No HTTP answer. The counts so far are discarded and no run is recorded.                                               | [retain-scope-failures.test.ts](../../test/retention/retain-scope-failures.test.ts): "a halt after an earlier buffer failed records no run and throws"                            |

<!-- src: packages/events/src/retention/retain-scope.ts:206-210, packages/events/src/retention/retain-scope.ts:211-234, packages/events/src/retention/retain-scope.ts:142-153, packages/events/test/retention/retain-scope.test.ts:11, packages/events/test/retention/retain-scope.test.ts:15, packages/events/test/retention/retain-scope-failures.test.ts:13, packages/events/test/retention/retain-scope-failures.test.ts:120 -->

## Steps

- **S1** Receipts that are completed or failed and expired are purged, with their value keys. A receipt of a client waits until the client acknowledged it.
- **S2** Receipt change records older than `transientRecords` and job history older than `jobHistory` are purged, in that order.
- **S3** The deployment scope keeps no stream tickets.
- **S4** Tickets whose `expiresAt` lies before the `streamTickets` horizon are purged.
- **S5** A declared stream with a retention rule expires its records. A stream of an entity with another tenancy than this scope's is skipped.
- **S6** A halt is thrown on; any other error ends only the buffer or stream that raised it.
- **S7** The run counts only buffers that began, and holds a horizon only for a buffer that drained.
- **S8** The run's outcome is `failed` when any buffer failed; its error comes from the first failure.

<!-- src: packages/events/src/retention/retain-scope.ts:166-169, packages/events/src/retention/purge-expired-receipts.ts:31-47, packages/events/src/retention/retain-scope.ts:170-175, packages/events/src/retention/retain-scope.ts:176-181, packages/events/src/retention/purge-expired-tickets.ts:17-19, packages/events/src/retention/retain-scope.ts:182-204, packages/events/src/retention/retain-scope.ts:142-153, packages/events/src/retention/retain-scope.ts:211-220, packages/events/src/retention/retain-scope.ts:228-229 -->

## Settings and limits

- `batchSize`: setting, integer `1` to `100000`, default `1000`; the rows one unit removes from one buffer.
- `maxBatchesPerPass`: setting, integer `1` to `1000000`, default `100`; the batches one buffer runs in one pass.
- `transientRecords`: setting, duration of at least `P7D`, default `P7D`; the age of receipt change records.
- `jobHistory`: setting, duration, default `P7D`; the age of job history.
- `streamTickets`: setting, duration, default `P1D`; the time a ticket stays after it expires.

<!-- src: packages/events/src/retention/create-retention.ts:84-100, packages/events/src/retention/retention-options.ts:3-32 -->

## Where to go next

- [Run a retention pass](run-a-retention-pass.md): the flow that visits each scope.
- [Events flows](README.md): every flow of this package.
- [@keelwerk/events](../../README.md): what the package adds and how to use it.
