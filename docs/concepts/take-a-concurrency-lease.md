# Take a concurrency lease

<!-- page: template=flow-page/1 head=a1eff492 -->

A call or stream asks for one slot of a count the deployment keeps across processes; the answer is a release to give back once.

<!-- src: packages/core/src/quotas/concurrency-leases.ts:61-68, packages/core/src/quotas/concurrency-leases.ts:183-209 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Charge the request rate and slot](charge-the-request-rate-and-slot.md), [Hold a connection slot](hold-a-connection-slot.md).

## Diagram

```mermaid
flowchart TD
  START(["A call asks for a slot"])
  S1{"Slots in use below the limit?"}
  S2{"Held unit free and total within limit?"}
  S3["Wait for the next write of the pair"]
  S4["Hold the units wanted in one unit"]
  S5{"The store write succeeds?"}
  S6{"Take fits beside other holders?"}
  E1(["E1: core.concurrency_limited 429"])
  E2(["E2: continues"])
  E3(["E3: passed through"])
  E4(["E4: core.concurrency_limited 429"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 --> S4
  S4 --> S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3,E5 neutral
  class E1,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.concurrency_limited` | The slots this process already uses stand at the limit of the take. | 429 with `retryAfter` `1` and details `dimension` and `limit`; nothing is written. | `packages/core/src/quotas/concurrency-leases.ts:186` |
| E2 | `continues` | The pair holds a unit it does not use and its last total is within the limit. | No answer is sent; the call gets a release, and no write happens. | [concurrency-leases.test.ts](../../packages/core/src/quotas/concurrency-leases.test.ts): "a slot that ended is taken again without a write" |
| E3 | `passed through` | The write to the control store fails. | The store's error unchanged, for every take that the write answered. | [concurrency-leases.test.ts](../../packages/core/src/quotas/concurrency-leases.test.ts): "a take that needs a write is refused with the error of the store, one within the held units is admitted" |
| E4 | `core.concurrency_limited` | The write finds the units of the other holders and the earlier takes leave no room. | 429 with `retryAfter` `1` and details `dimension` and `limit`. | [concurrency-leases.test.ts](../../packages/core/src/quotas/concurrency-leases.test.ts): "a write past the limit holds only what fits, so the total of the store never stands above it" |
| E5 | `continues` | The write finds room for the take. | No answer is sent; the call gets a release, and the lease row holds the slot. | [concurrency-leases.test.ts](../../packages/core/src/quotas/concurrency-leases.test.ts): "takes that wait for a write share the next one" |

<!-- src: packages/core/src/quotas/concurrency-leases.ts:43-50, packages/core/src/quotas/concurrency-leases.ts:186, packages/core/src/quotas/concurrency-leases.ts:200-202, packages/core/src/quotas/concurrency-leases.ts:122-153, packages/core/src/quotas/concurrency-leases.test.ts:25, packages/core/src/quotas/concurrency-leases.test.ts:103, packages/core/src/quotas/concurrency-leases.test.ts:47, packages/core/src/quotas/concurrency-leases.test.ts:35 -->

## Steps

- **S1** The pair is one kind of count for one tenant or backend. Its slots in use are part of every total, so no store can answer lower than they stand.
- **S2** The fast path needs no write when no write is in flight, a held unit is unused and the last total is within the limit. A lease held anew has no total to trust.
- **S3** Takes that wait share the next write of their pair. At most one write per pair is in flight, and a renew of the pair ends first.
- **S4** One unit of the control store holds the slots in use plus the waiting takes. It then decides each take in order, against its own limit.
- **S5** A failed write rejects the takes it answered and leaves the pair as it was. Takes that arrived meanwhile get the next write.
- **S6** A take fits when the other holders' units, the units granted so far and this slot stay within the limit. The lease then holds only what fits, or is released at 0.

<!-- src: packages/core/src/quotas/concurrency-leases.ts:21-35, packages/core/src/quotas/concurrency-leases.ts:70-101, packages/core/src/quotas/concurrency-leases.ts:122-153, packages/core/src/quotas/concurrency-leases.ts:168-181, packages/core/src/quotas/concurrency-leases.ts:183-209 -->

The release gives the slot back once; a second call does nothing.

<!-- src: packages/core/src/quotas/concurrency-leases.ts:108-116 -->

## Settings and limits

- `core.concurrentInvocations`: quota, default `100`; the limit of invocations, per tenant or backend.
- `core.liveSubscriptions`: quota, default `1000`; the limit of subscriptions.
- `core.liveConnections`: quota, default `1000`; the limit of streams and sockets.
- A lease lapses `30000` ms after its holder last wrote it.

<!-- src: packages/core/src/core-module/core-quotas.ts:15-17, packages/core/src/control/presumed-gone-after-ms.ts:2, packages/core/src/quotas/concurrency-leases.ts:127-129 -->

## Where to go next

- [Keep the concurrency leases](keep-the-concurrency-leases.md): the pass that renews and sweeps the leases.
- [Charge the request rate and slot](charge-the-request-rate-and-slot.md): the invocation and subscription slots.
- [Hold a connection slot](hold-a-connection-slot.md): the slot of a stream or socket.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
