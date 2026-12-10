# Cache and hold quota tokens

<!-- page: template=flow-page/1 head=a1eff492 -->

A request takes its rate tokens through the process's allowance: limits come from the quota cache, tokens are held between requests, and a hold ends by lapse or by refusal.

<!-- src: packages/core/src/quotas/create-process-allowance.ts:60-239, packages/core/src/quotas/request-rate-admission.ts:57-107, packages/core/src/quotas/held-tokens.ts:33-82 -->

Reached from: [Flows](../flows/README.md), [Charge the request rate and slot](charge-the-request-rate-and-slot.md), [Admit a call against quotas](admit-a-call-against-quotas.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A request takes its rate tokens"])
  S1[["Read a limit from the quota cache"]]
  S2{"Every bucket limit is usable?"}
  S3{"Dry run?"}
  S4["Check each bucket that holds no token"]
  S5{"Every check passes?"}
  S6{"Held tokens cover every bucket?"}
  S7["Take in one unit, drawing extra tokens"]
  S8{"The unit ended well?"}
  E1(["E1: core.rate_limited 429"])
  E2(["E2: continues"])
  E3(["E3: core.rate_limited 429"])
  E4(["E4: continues"])
  E5(["E5: core.rate_limited 429"])
  E6(["E6: core.rate_limited 429"])
  E7(["E7: passed through"])
  E8(["E8: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S6
  S4 --> S5
  S5 -->|"yes"| E2
  S5 -->|"no"| E3
  S6 -->|"yes"| E4
  S6 -->|"no"| S7
  S7 --> S8
  S8 -->|"bucket empty"| E5
  S8 -->|"clock stepped back"| E6
  S8 -->|"store fails"| E7
  S8 -->|"yes"| E8
  click S1 href "read-a-limit-from-the-quota-cache.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E4,E7,E8 neutral
  class E1,E3,E5,E6 err
  class S1 link
```

Links in the diagram: [Read a limit from the quota cache](read-a-limit-from-the-quota-cache.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.rate_limited` | A bucket's capacity is below 1, or its capacity or refill rate is not finite or not above 0. | 429 "Too many requests." with `retryAfter` `1`; no unit opens. | [process-allowance.test.ts](../../packages/core/test/quotas/process-allowance.test.ts): "a limit with capacity below 1 is refused with wait 1 and opens no unit" |
| E2 | `continues` | A dry run, and every bucket holds a token or passes its check. | No answer is sent; nothing is taken and nothing is held. | [process-allowance.test.ts](../../packages/core/test/quotas/process-allowance.test.ts): "a dry take reads check in a read-only unit and changes nothing" |
| E3 | `core.rate_limited` | A dry run, and a bucket's check refuses. | 429 "Too many requests." with `retryAfter` rounded up. | none |
| E4 | `continues` | A fresh held token of each bucket is taken, in order. | No answer is sent; no unit opens and the call goes on. | [process-allowance.test.ts](../../packages/core/test/quotas/process-allowance.test.ts): "a draw within holdMs takes n and serves the next n - 1 requests without a unit" |
| E5 | `core.rate_limited` | A bucket the unit reads or takes is empty. | 429 "Too many requests." with `retryAfter` rounded up; no shared bucket loses a token. | [process-allowance.test.ts](../../packages/core/test/quotas/process-allowance.test.ts): "a refused request takes nothing of the buckets before the one that refused" |
| E6 | `core.rate_limited` | A bucket refuses a take its check allowed, after the clock stepped back. | 429 "Too many requests." with the bucket's `retryAfter`; the unit rolls back. | [process-allowance-refusal.test.ts](../../packages/core/test/quotas/process-allowance-refusal.test.ts): "a take that refuses after its check allowed rolls the unit back" |
| E7 | `passed through` | The store fails with an error other than a bucket refusal. | The store's error unchanged; the held tokens of the request go back. | none |
| E8 | `continues` | Every bucket gave its token. | No answer is sent; the tokens a draw left stay held for the next requests. | [process-allowance.test.ts](../../packages/core/test/quotas/process-allowance.test.ts): "the first touch of a bucket takes one token from the shared bucket" |

<!-- src: packages/core/src/quotas/create-process-allowance.ts:24-31, packages/core/src/quotas/create-process-allowance.ts:112, packages/core/src/quotas/request-rate-admission.ts:98-106, packages/core/test/quotas/process-allowance.test.ts:188, packages/core/src/quotas/create-process-allowance.ts:116-138, packages/core/test/quotas/process-allowance.test.ts:160, packages/core/src/quotas/create-process-allowance.ts:139-148, packages/core/test/quotas/process-allowance.test.ts:16, packages/core/src/quotas/create-process-allowance.ts:182-210, packages/core/test/quotas/process-allowance.test.ts:101, packages/core/src/quotas/create-process-allowance.ts:212-227, packages/core/test/quotas/process-allowance-refusal.test.ts:28, packages/core/src/quotas/create-process-allowance.ts:228-236, packages/core/test/quotas/process-allowance.test.ts:8 -->

## Steps

- **S1** The request-rate step reads the limit of each bucket, the principal's, the action class's and the tenant's, from the quota cache. The buckets are taken in that order.
- **S2** A limit is usable when its capacity and refill rate are finite, the capacity is at least 1 and the refill rate is above 0.
- **S3** A dry run, such as an explain call, only looks; it takes and holds nothing.
- **S4** A bucket with a fresh held token passes without a read. The others are read in one read-only unit; the first refusal stops the rest.
- **S5** One refused check refuses the request.
- **S6** A held token is fresh until `holdMs` after its take and counts at least 1. Held tokens are taken in bucket order, up to the first bucket that needs the store.
- **S7** Every store bucket but the last is locked and read before any is taken. A bucket that is fresh but holds no token draws up to a tenth of its capacity, at most 10; a bucket with no fresh token, and every other bucket, costs 1. A draw that does not fit is retried with 1.
- **S8** A served request keeps the tokens its draw left, dated from its start. A refused request settles nothing and puts the held tokens it used back; a lapsed or dropped bucket gets none.

<!-- src: packages/core/src/quotas/request-rate-admission.ts:61-92, packages/core/src/quotas/create-process-allowance.ts:24-31, packages/core/src/quotas/request-rate-admission.ts:98, packages/core/src/quotas/create-process-allowance.ts:116-138, packages/core/src/quotas/create-process-allowance.ts:75-87, packages/core/src/quotas/create-process-allowance.ts:139-148, packages/core/src/quotas/create-process-allowance.ts:149-211, packages/core/src/quotas/create-process-allowance.ts:33-35, packages/core/src/quotas/create-process-allowance.ts:88-107, packages/core/src/quotas/create-process-allowance.ts:228-236 -->

## Settings and limits

- A hold lasts `1000` ms from the draw, and a clock that steps back lapses it at once; held tokens are never returned to the shared bucket.
- At most `10000` held buckets in all; above that the least recently used bucket of the scope with the most entries is dropped, with at most 9 tokens.
- A draw takes at most 10 tokens in all, one of them spent by the request and the rest held; a draw of one token is taken even when a tenth of the capacity is below one.
- Across processes, at most one fewer token than the draw is lost or spent early, per process and bucket.
- A job, a call in the deployment scope and a call without a target scope take no token; a core action is exempt from the storage limits.

<!-- src: packages/core/src/quotas/create-process-allowance.ts:6-9, packages/core/src/quotas/create-process-allowance.ts:47-59, packages/core/src/quotas/held-tokens.ts:19-32, packages/core/src/quotas/create-process-allowance.ts:33-35, packages/core/src/quotas/request-rate-admission.ts:59-60, packages/core/src/quotas/is-exempt-from-admission.ts:8-10 -->

## Where to go next

- [Read a limit from the quota cache](read-a-limit-from-the-quota-cache.md): where the limits come from.
- [Charge the request rate and slot](charge-the-request-rate-and-slot.md): the step that calls the allowance.
- [Admit a call against quotas](admit-a-call-against-quotas.md): the storage check of a command.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
