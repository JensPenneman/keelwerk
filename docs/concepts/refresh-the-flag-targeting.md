# Refresh the flag targeting

<!-- page: template=flow-page/1 head=a1eff492 -->

Before a snapshot is built, the targeting cache reloads its stored rows when they are 1000 ms old, and never waits longer than one read bound.

<!-- src: packages/core/src/flags/targeting-cache.ts:48-57, packages/core/src/flags/targeting-cache.ts:324-336 -->

Reached from: [Build a flag snapshot](build-a-flag-snapshot.md), [Answer a client flag document](answer-a-client-flag-document.md), [Resolve flag targeting](resolve-flag-targeting.md).

Targeting rows are the stored documents of the `core.flag` rows. The cache holds them compiled in memory, so a flag resolves without a read of the store.

## Diagram

```mermaid
flowchart TD
  START(["A snapshot calls fresh"])
  S1[["Follow the flag change feed"]]
  S2{"Rows loaded before?"}
  S3{"Recent failure and no load running?"}
  S4{"Rows younger than 1000 ms?"}
  S5{"A load is running?"}
  S6{"Last read failed under 1000 ms ago?"}
  S7{"Two reads still open?"}
  S8["Read the rows within 5000 ms"]
  S9{"The read answered in time?"}
  S10["Compile the rows and keep them"]
  S11["Log the failure and keep the rows"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  E5(["E5: ok"])
  E6(["E6: ok"])
  E7(["E7: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| S3
  S2 -->|"yes"| S4
  S3 -->|"yes"| E1
  S3 -->|"no"| S7
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 -->|"yes"| E4
  S6 -->|"no"| S7
  S7 -->|"yes"| E5
  S7 -->|"no"| S8
  S8 --> S9
  S9 -->|"yes"| S10
  S9 -->|"no"| S11
  S10 --> E6
  S11 --> E7
  click S1 href "follow-the-flag-change-feed.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4,E5,E6,E7 ok
  class S1 link
```

Links in the diagram: [Follow the flag change feed](follow-the-flag-change-feed.md).

## Endings

`fresh` always resolves and never rejects. Every ending is an `ok` that goes on to the snapshot; the When column tells which rows the snapshot then reads.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | No rows are loaded, no load runs, and the last read failed under 1000 ms ago. | No wait and no read. The snapshot goes on with no rows, so the targeting provider passes every flag on. | none |
| E2 | `ok` | Rows are loaded and were loaded under 1000 ms ago. | No wait and no read. The snapshot reads the loaded rows. | [targeting-cache.test.ts](../../packages/core/src/flags/targeting-cache.test.ts): "with the feed down a flag turned off is served until 1 s after the last load, then DISABLED" |
| E3 | `ok` | The rows are 1000 ms old or more and a load is already running. | No wait. The snapshot reads the loaded rows. | [targeting-cache.test.ts](../../packages/core/src/flags/targeting-cache.test.ts): "a second caller does not wait for a load in flight" |
| E4 | `ok` | The rows are 1000 ms old or more and the last read failed under 1000 ms ago. | No wait and no read. The snapshot reads the loaded rows. | none |
| E5 | `ok` | Two earlier reads of the store have not settled. | No new read starts. The snapshot goes on with the rows it has. | [targeting-cache-failures.test.ts](../../packages/core/src/flags/targeting-cache-failures.test.ts): "at most two reads are outstanding: with reads that never settle no third starts, and when one settles loading resumes" |
| E6 | `ok` | The read answers within 5000 ms. | The rows are replaced by the newly compiled ones; the load time is set and the failure mark is cleared. | [targeting-cache.test.ts](../../packages/core/src/flags/targeting-cache.test.ts): "the first fresh() loads and the provider answers from the rows" |
| E7 | `ok` | The read fails or does not answer within 5000 ms. | The failure is logged at error level. The snapshot goes on with the rows it has; a call reads again once `targetingRefreshMs` (1000 ms) has passed since the failure. | [targeting-cache-failures.test.ts](../../packages/core/src/flags/targeting-cache-failures.test.ts): "a reload that never answers does not block a snapshot or jam the cache; the last rows serve, then STALE, and a later read recovers" |

<!-- src: packages/core/src/flags/targeting-cache.ts:324-336, packages/core/src/flags/targeting-cache.ts:126-169, packages/core/src/flags/targeting-cache.ts:229-236, packages/core/src/flags/targeting-cache.test.ts:42, packages/core/src/flags/targeting-cache.test.ts:182, packages/core/src/flags/targeting-cache-failures.test.ts:135, packages/core/src/flags/targeting-cache.test.ts:17, packages/core/src/flags/targeting-cache-failures.test.ts:33 -->

## Steps

- **S1** The first call of `fresh` starts the follow of the change feed; repeated calls find it running.
- **S2** The cache holds no rows until its first load succeeds.
- **S3** Without rows, a caller waits for the load. After a failed read, callers go on for 1000 ms without a new read.
- **S4** Loaded rows are used as they are while they are younger than `targetingRefreshMs`.
- **S5** One load runs at a time. A caller that finds one running does not wait for it, once rows exist.
- **S6** A failed read also holds back a reload for `targetingRefreshMs`.
- **S7** A read that timed out keeps running in the store adapter. At most `targetingMostOpenReads` reads are open at once.
- **S8** The read of the rows is bounded by `targetingReadTimeoutMs`. A caller never waits longer than that bound for a load.
- **S9** A wake of the change feed during a load runs the load once more afterwards.
- **S10** A row whose key no flag can have is ignored and logged once. A row that fails its compile is refused and logged once; its flag serves the declared default. See [Compile a flag and its gate](compile-a-flag-and-its-gate.md).
- **S11** The error is logged as "the flag targeting could not be loaded; rows already loaded keep serving".

<!-- src: packages/core/src/flags/targeting-cache.ts:324-336, packages/core/src/flags/targeting-cache.ts:238-242, packages/core/src/flags/targeting-cache.ts:171-187, packages/core/src/flags/targeting-cache.ts:126-169, packages/core/src/flags/targeting-cache.ts:109-124, packages/core/src/flags/targeting-cache.ts:229-236 -->

## Settings and limits

- `targetingRefreshMs`: fixed, `1000` ms; how old loaded rows may be before the next snapshot reloads them.
- `targetingReadTimeoutMs`: fixed, `5000` ms; how long one read of the rows may take before it counts as failed.
- `targetingMostOpenReads`: fixed, `2`; reads of the store open at once, timed-out ones included.

<!-- src: packages/core/src/flags/targeting-refresh-ms.ts:2, packages/core/src/flags/targeting-read-timeout-ms.ts:2, packages/core/src/flags/targeting-most-open-reads.ts:5, packages/core/src/flags/targeting-cache.ts:74 -->

## Where to go next

- [Follow the flag change feed](follow-the-flag-change-feed.md): how a wake reloads the rows.
- [Resolve flag targeting](resolve-flag-targeting.md): how loaded rows answer a flag.
- [Compile a flag and its gate](compile-a-flag-and-its-gate.md): how a stored row is checked.
- [Build a flag snapshot](build-a-flag-snapshot.md): the snapshot that waits on this refresh.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
