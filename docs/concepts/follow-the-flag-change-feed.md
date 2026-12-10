# Follow the flag change feed

<!-- page: template=flow-page/1 head=a1eff492 -->

The targeting cache listens to a feed of changes to its rows, reloads on each wake, and subscribes again with a growing wait when the feed fails or ends.

<!-- src: packages/core/src/flags/targeting-cache.ts:201-227, packages/core/src/flags/targeting-cache.ts:238-242 -->

Reached from: [Refresh the flag targeting](refresh-the-flag-targeting.md), [Resolve flag targeting](resolve-flag-targeting.md).

The change feed is the stream of wakes the control namespace sends when flag rows change. A wake does not say which row changed; it tells the cache to reload.

## Diagram

```mermaid
flowchart TD
  START(["A refresh or a start follows the feed"])
  S1{"Already following?"}
  S2{"The signal is aborted?"}
  S3{"The feed was lost before?"}
  S4["Reload the rows once"]
  S5["Subscribe and reload on each wake"]
  S6{"Subscription lived 30000 ms?"}
  S7["Reset the wait to 1000 ms"]
  S8["Wait, then double the wait"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> S5
  S5 --> S6
  S6 -->|"yes"| S7
  S6 -->|"no"| S8
  S7 --> S8
  S8 --> S2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

No HTTP answer is sent. The follow runs in the background and has no caller waiting on it.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The cache already follows the feed. | Nothing: no second feed starts. | none |
| E2 | `ok` | The signal of the cache, or of the start, is aborted. | Nothing: the loop ends and no further subscription is made. | none |

<!-- src: packages/core/src/flags/targeting-cache.ts:238-242, packages/core/src/flags/targeting-cache.ts:207-227 -->

## Steps

- **S1** The first `fresh`, `firstLoad` or provider start sets the following mark; a repeated call returns. The provider start follows until its own signal or the cache's signal aborts.
- **S2** The loop runs while the signal is not aborted.
- **S3** The first round only subscribes. Every following round is a resubscription.
- **S4** A resubscription loads the rows once, for what the gap may have missed.
- **S5** Each wake resets the wait to `targetingResubscribeMs` and starts a load; a wake during a load reruns it once afterwards. A feed that ends, or throws, while the signal is not aborted is logged: "the flag change feed ended; it is subscribed again" or "the flag change feed failed; it is subscribed again".
- **S6** A subscription that lived `targetingResubscribeMaxMs` or longer starts the wait over.
- **S7** The wait returns to `targetingResubscribeMs`.
- **S8** The wait runs, then doubles, up to `targetingResubscribeMaxMs`. The loop then subscribes again.

<!-- src: packages/core/src/flags/targeting-cache.ts:207-227, packages/core/src/flags/targeting-cache.ts:171-187, packages/core/src/flags/targeting-cache.ts:189-199, packages/core/src/flags/targeting-cache.ts:313-316 -->

## Settings and limits

- `targetingResubscribeMs`: fixed, `1000` ms; the wait before the first new subscription. A test may override it with `options.timing.resubscribeMs`.
- `targetingResubscribeMaxMs`: fixed, `30000` ms; the longest wait between two subscriptions, and the lifetime that resets the wait.

<!-- src: packages/core/src/flags/targeting-resubscribe-ms.ts:2, packages/core/src/flags/targeting-resubscribe-max-ms.ts:2, packages/core/src/flags/targeting-cache.ts:31-32, packages/core/src/flags/targeting-cache.ts:75 -->

## Where to go next

- [Refresh the flag targeting](refresh-the-flag-targeting.md): the load that each wake starts.
- [Resolve flag targeting](resolve-flag-targeting.md): how the loaded rows answer a flag.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
