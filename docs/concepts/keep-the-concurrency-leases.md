# Keep the concurrency leases

<!-- page: template=flow-page/1 head=a1eff492 -->

A service of each serving or working process renews the leases of its slots every 10 seconds and sweeps the leases of processes that stopped.

<!-- src: packages/core/src/runtime/keep-leases.ts:15-44, packages/core/src/quotas/concurrency-leases.ts:242-254, packages/core/src/control/heartbeat-every-ms.ts:2 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Take a concurrency lease](take-a-concurrency-lease.md).

## Diagram

```mermaid
flowchart TD
  START(["The lease keeper starts"])
  S1{"The runtime keeps slots?"}
  S2{"Ten seconds pass without a stop?"}
  S3["Cut the pairs into parts of 1000"]
  S4["Renew the leases of each part"]
  S5{"Every renew succeeds?"}
  S6["Sweep the expired leases"]
  S7{"The sweep succeeds?"}
  E1(["E1: nothing to do"])
  E2(["E2: stopped at shutdown"])
  E3(["E3: left for next run"])
  E4(["E4: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 --> S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 --> S7
  S7 -->|"no"| E3
  S7 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `nothing to do` | The runtime was started without slots to keep. | No HTTP answer; the service starts no loop. | [keep-leases.test.ts](../../packages/core/src/runtime/keep-leases.test.ts): "a start without slots waits for nothing" |
| E2 | `stopped at shutdown` | The stop signal ends the wait before the next pass. | No HTTP answer; no pass follows and the leases are left to lapse. | [keep-leases.test.ts](../../packages/core/src/runtime/keep-leases.test.ts): "stop aborts the wait of the loop, so no pass follows" |
| E3 | `left for next run` | A renew or the sweep fails. | No HTTP answer; a warn line holds the error code, and the next pass runs 10 seconds after the failed one ended. | [keep-leases.test.ts](../../packages/core/src/runtime/keep-leases.test.ts): "logs a failed pass at warn with its code and goes on" |
| E4 | `done` | Every renew and the sweep succeed. | No HTTP answer; each lease holds the slots in use, and expired leases are gone. | [concurrency-leases.test.ts](../../packages/core/src/quotas/concurrency-leases.test.ts): "a pass renews what is held, so a holder that keeps passing is never swept"; [keep-leases.test.ts](../../packages/core/src/runtime/keep-leases.test.ts): "runs the pass of the counter every ten seconds of the clock after the last pass has ended, in the roles serve and work" |

<!-- src: packages/core/src/runtime/keep-leases.ts:24, packages/core/src/runtime/keep-leases.ts:28, packages/core/src/runtime/keep-leases.ts:29-36, packages/core/src/runtime/keep-leases.ts:40-43, packages/core/src/quotas/concurrency-leases.ts:242-254, packages/core/src/runtime/keep-leases.test.ts:108, packages/core/src/runtime/keep-leases.test.ts:95, packages/core/src/runtime/keep-leases.test.ts:87, packages/core/src/quotas/concurrency-leases.test.ts:72, packages/core/src/runtime/keep-leases.test.ts:76 -->

## Steps

- **S1** The service is `core.leases`, for the roles `serve` and `work`. Without slots it starts nothing.
- **S2** The first pass runs 10 seconds after the start; each next pass 10 seconds after the last pass ended. A stop ends the loop and waits for a pass that runs.
- **S3** A pair with a write in flight is left out, since that write sets its own lease. A pair forgotten meanwhile is left out too.
- **S4** One unit per part sets each lease to the slots in use. A lease that had lapsed makes the total unknown, so the next take of that pair asks the store.
- **S5** A failed renew ends the pass before the sweep. Every part renews before the sweep starts.
- **S6** The sweep removes expired leases of subscriptions, connections and invocations, at most 1000 rows of each kind per pass.
- **S7** A failed sweep is logged as a failed renew is.

<!-- src: packages/core/src/runtime/keep-leases.ts:15-37, packages/core/src/quotas/concurrency-leases.ts:213-254 -->

## Settings and limits

- A pass runs every `10000` ms of the runtime clock, counted from the end of the last pass.
- At most `1000` pairs in one renew; at most `1000` expired rows per kind in one sweep.
- A lease lapses `30000` ms after its holder last wrote it.

<!-- src: packages/core/src/control/heartbeat-every-ms.ts:2, packages/core/src/runtime/keep-leases.ts:27-35, packages/core/src/quotas/concurrency-leases.ts:7-9, packages/core/src/control/presumed-gone-after-ms.ts:2 -->

## Where to go next

- [Take a concurrency lease](take-a-concurrency-lease.md): how a slot is counted in the leases.
- [Start and stop the runtime](start-and-stop-the-runtime.md): the services that run with the runtime.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
