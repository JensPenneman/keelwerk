# Read a limit from the quota cache

<!-- page: template=flow-page/1 head=a1eff492 -->

A call asks the quota cache for a limit; the cache serves what it holds, reloads when its rows are old, and resolves the limit of the tenant, backend or deployment.

<!-- src: packages/core/src/quotas/create-quota-cache.ts:57-297, packages/core/src/quotas/resolve-limits.ts:37-79 -->

Reached from: [Flows](../flows/README.md), [Cache and hold quota tokens](cache-and-hold-quota-tokens.md), [Charge the request rate and slot](charge-the-request-rate-and-slot.md), [Admit a call against quotas](admit-a-call-against-quotas.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A call asks for a quota limit"])
  S1{"Rows loaded and under 1000 ms old?"}
  S2{"No load running, last failure under 1000 ms ago?"}
  S3["Wait for one load, at most 5000 ms"]
  S4{"Joined load succeeded but is stale?"}
  S5["Wait for one more load"]
  S6{"The registry declares the quota?"}
  S7{"The declared default parses?"}
  S8["Resolve the limit of the scope"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"yes"| S6
  S1 -->|"no"| S2
  S2 -->|"yes"| S6
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S6
  S6 -->|"no"| E1
  S6 -->|"yes"| S7
  S7 -->|"no"| E2
  S7 -->|"yes"| S8
  S8 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The registry declares no quota with the asked name. | 500 with the message `The registry declares no quota <ref>.` | none |
| E2 | `core.internal` | The declared default of the quota does not parse. | 500 with the message `The default of the quota <ref> does not parse.` | [resolve-limits.test.ts](../../packages/core/src/quotas/resolve-limits.test.ts): "a declared default that does not parse is internal" |
| E3 | `continues` | The limit is resolved. | No answer is sent; the caller gets the limit as a count, bytes or a rate and goes on. | [resolve-limits.test.ts](../../packages/core/src/quotas/resolve-limits.test.ts): "a tenant row, else the configured value of the backend, else the declared default"; [resolve-limits.test.ts](../../packages/core/src/quotas/resolve-limits.test.ts): "a tenant value above the backend value is clamped member by member" |

<!-- src: packages/core/src/quotas/create-quota-cache.ts:246-250, packages/core/src/quotas/resolve-limits.ts:47-53, packages/core/src/quotas/resolve-limits.test.ts:218, packages/core/src/quotas/resolve-limits.ts:54-78, packages/core/src/quotas/resolve-limits.test.ts:42, packages/core/src/quotas/resolve-limits.test.ts:61 -->

## Steps

- **S1** The cache keeps the quota rows of the tenants and the configured values of the backends in memory. A load reads both and swaps both, or neither.
- **S2** After a failed load the last rows keep serving until the refresh period has passed. A feed of changes wakes the cache sooner; a feed that fails or ends is subscribed again after a pause.
- **S3** One load runs at a time, and a wake during a load reruns it once. A caller waits for it at most `5000` ms; a read that takes longer counts as failed and the last rows keep serving.
- **S4** A caller that joined a load that began a refresh period or more ago waits for one more load, so it sees a change that came after that load began.
- **S5** A load that fails, or is still running at the wait bound, is not repeated for that caller.
- **S6** The quota is looked up by its reference in the registry.
- **S7** A default that does not parse is an `internal` error.
- **S8** Deployment scope: the default. Backend scope: the configured value of the backend, else the default. Tenant scope: the tenant's row, clamped member by member to the backend's value, else the backend's value.

<!-- src: packages/core/src/quotas/create-quota-cache.ts:23-56, packages/core/src/quotas/create-quota-cache.ts:97-154, packages/core/src/quotas/create-quota-cache.ts:189-213, packages/core/src/quotas/create-quota-cache.ts:156-175, packages/core/src/quotas/create-quota-cache.ts:215-222, packages/core/src/quotas/create-quota-cache.ts:264-290, packages/core/src/quotas/resolve-limits.ts:27-79, packages/core/src/quotas/create-quota-cache.ts:291-295 -->

## Settings and limits

- Refresh period `1000` ms: how old loaded rows may be before the next call reloads them.
- Read bound `5000` ms: how long one read of the rows may take before it counts as failed.
- At most `2` reads of the rows open at once; a read that timed out keeps running, so no new one starts while two are open.
- Until the first load succeeds the declared defaults serve; afterwards rows that cannot be read keep serving, so a lowered limit is never raised by a fallback.
- The start of the runtime waits for the first load, which fails with `core.unavailable` when no read ends in time.

<!-- src: packages/core/src/flags/targeting-refresh-ms.ts:2, packages/core/src/flags/targeting-read-timeout-ms.ts:2, packages/core/src/flags/targeting-most-open-reads.ts:6, packages/core/src/quotas/create-quota-cache.ts:46-56, packages/core/src/quotas/create-quota-cache.ts:35-44, packages/core/src/quotas/create-quota-cache-loading.test.ts:209 -->

## Where to go next

- [Cache and hold quota tokens](cache-and-hold-quota-tokens.md): the tokens that use these limits.
- [Charge the request rate and slot](charge-the-request-rate-and-slot.md): the step that reads them first.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
