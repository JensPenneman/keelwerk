# Resolve flag targeting

<!-- page: template=flow-page/1 head=a1eff492 -->

The targeting provider `core.targeting` answers a flag from the compiled rows in memory, or passes the flag on to the next provider.

<!-- src: packages/core/src/flags/targeting-cache.ts:35-47, packages/core/src/flags/targeting-cache.ts:254-307 -->

Reached from: [Build a flag snapshot](build-a-flag-snapshot.md), [Refresh the flag targeting](refresh-the-flag-targeting.md), [Follow the flag change feed](follow-the-flag-change-feed.md).

A provider is a part of the flag chain that answers for a flag, or passes it on. A slot names one row: the key for the deployment-wide row, `<key>@<backendId>` for a backend's row. A kill switch is a flag whose purpose is `kill-switch`.

## Diagram

```mermaid
flowchart TD
  START(["The flag chain asks core.targeting"])
  S1{"Rows loaded?"}
  S2["Take the backend slot, then the deployment slot"]
  S3{"The row of the slot was refused?"}
  S4{"A row is stored for the slot?"}
  S5{"Another slot is left?"}
  S6{"Stale and not a kill switch?"}
  S7{"Row values fit the flag?"}
  S8["Evaluate the row for the context"]
  S9{"Rows are stale?"}
  E1(["E1: passed on"])
  E2(["E2: ok"])
  E3(["E3: passed on"])
  E4(["E4: ok"])
  E5(["E5: ok"])
  E6(["E6: ok"])
  E7(["E7: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"no"| S5
  S4 -->|"yes"| S6
  S5 -->|"yes"| S3
  S5 -->|"no"| E3
  S6 -->|"yes"| E4
  S6 -->|"no"| S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 --> S9
  S9 -->|"yes"| E6
  S9 -->|"no"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3 neutral
  class E2,E4,E5,E6,E7 ok
```

## Endings

No HTTP answer is sent. Each ending is the answer of one provider inside the flag chain.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed on` | No rows have been loaded. | No answer: the next provider is asked. | [targeting-cache-failures.test.ts](../../packages/core/src/flags/targeting-cache-failures.test.ts): "a read that never answers does not block the first snapshots; the flag passes on, and the store is read again once it answers" |
| E2 | `ok` | The row of the backend slot, or of the deployment slot, failed its compile at load. | The declared default with `reason` `ERROR` and `errorCode` `PARSE_ERROR`; a kill switch answers `false`, so it reads closed. | [targeting-cache.test.ts](../../packages/core/src/flags/targeting-cache.test.ts): "a stored row that cannot be read as declared serves a kill switch closed and another flag its default, both with PARSE_ERROR" |
| E3 | `passed on` | Neither slot holds a row. | No answer: the next provider is asked. | none |
| E4 | `ok` | A row exists, the last load is 30000 ms old or older, and the flag is not a kill switch. | The declared default with `reason` `STALE` and the row's `ruleVersion`. | [targeting-cache.test.ts](../../packages/core/src/flags/targeting-cache.test.ts): "with the store unreadable the rows serve until 30 s, then the default with STALE" |
| E5 | `ok` | The row compiles but its values break the flag's declaration. | The declared default with `reason` `ERROR`, `errorCode` `PARSE_ERROR` and the row's `ruleVersion`; a kill switch reads closed. | [targeting-cache.test.ts](../../packages/core/src/flags/targeting-cache.test.ts): "a stored row that compiles but no longer fits the declaration serves the default with ERROR and logs once" |
| E6 | `ok` | A kill switch is evaluated and the last load is 30000 ms old or older. | The value its row evaluates to, with `reason` `STALE`, so stale rows never reopen a closed switch. | [targeting-cache.test.ts](../../packages/core/src/flags/targeting-cache.test.ts): "with the store unreadable a kill switch keeps its last loaded value, with STALE, where another flag serves its default" |
| E7 | `ok` | The row fits the flag and the last load is under 30000 ms old. | The value of the row's evaluation, with provider `core.targeting` and the row's `ruleVersion`. | [targeting-cache.test.ts](../../packages/core/src/flags/targeting-cache.test.ts): "a backend's row wins over the deployment-wide one; another backend's row never answers; deployment scope reads the deployment-wide row only"; "the first fresh() loads and the provider answers from the rows" |

<!-- src: packages/core/src/flags/targeting-cache.ts:254-307, packages/core/src/flags/targeting-cache.ts:244-252, packages/core/src/flags/targeting-cache-failures.test.ts:15, packages/core/src/flags/targeting-cache.test.ts:122, packages/core/src/flags/targeting-cache.test.ts:57, packages/core/src/flags/targeting-cache.test.ts:234, packages/core/src/flags/targeting-cache.test.ts:76, packages/core/src/flags/targeting-cache.test.ts:197, packages/core/src/flags/targeting-cache.test.ts:17 -->

## Steps

- **S1** The cache holds no rows before its first load. Until then every flag passes on.
- **S2** A call in deployment scope reads the deployment-wide slot only. A call in a backend reads the backend's slot first, then the deployment-wide slot.
- **S3** A row that failed its compile at load is recorded per slot. See [Compile a flag and its gate](compile-a-flag-and-its-gate.md).
- **S4** A slot with no stored row is skipped.
- **S5** The loop moves to the deployment-wide slot after the backend slot.
- **S6** Rows that were last loaded 30000 ms ago or longer stop answering for a flag with targeting. The default is served instead.
- **S7** The flag's declaration judges the row once per flag, slot and row version; the outcome is kept until the next load. One deployment-wide row is judged against the declaration of each app.
- **S8** A disabled row answers `DISABLED`. The first rule whose criteria all hold answers `TARGETING_MATCH` or `SPLIT`. Else the fallthrough answers `STATIC` or `SPLIT`. A split without a targeting key answers `TARGETING_KEY_MISSING`.
- **S9** A kill switch keeps the value of its last load when the store cannot be read; its reason becomes `STALE`.

<!-- src: packages/core/src/flags/targeting-cache.ts:255, packages/core/src/flags/targeting-cache.ts:256-260, packages/core/src/flags/targeting-cache.ts:262-267, packages/core/src/flags/targeting-cache.ts:268-277, packages/core/src/flags/targeting-cache.ts:278-304, packages/core/src/flags/evaluate-targeting.ts:84-103, packages/core/src/flags/evaluate-targeting.ts:36-72 -->

## Settings and limits

- `targetingStaleMs`: fixed, `30000` ms; how long after the last successful load the rows still answer.
- When no targeting cache is wired, `core.targeting` is inert: it answers nothing and passes every flag on.

<!-- src: packages/core/src/flags/targeting-stale-ms.ts:2, packages/core/src/flags/targeting-provider.ts:3-11, packages/core/src/flags/create-flag-chain.ts:7-19 -->

## Where to go next

- [Refresh the flag targeting](refresh-the-flag-targeting.md): how the rows are loaded and kept fresh.
- [Follow the flag change feed](follow-the-flag-change-feed.md): how a change reloads the rows.
- [Compile a flag and its gate](compile-a-flag-and-its-gate.md): how a stored row is checked and compiled.
- [Build a flag snapshot](build-a-flag-snapshot.md): the snapshot that asks the chain.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
