# Hold a connection slot

<!-- page: template=flow-page/1 head=a1eff492 -->

The HTTP host takes one slot of `core.liveConnections` for each open stream or socket, counted across the deployment, and gives it back when the connection ends.

<!-- src: packages/core/src/quotas/connection-slot.ts:7-33, packages/transport-http/src/take-stream-slot.ts:4-26 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Charge the request rate and slot](charge-the-request-rate-and-slot.md).

## Diagram

```mermaid
flowchart TD
  START(["A stream or socket opens"])
  S1{"Session is in the deployment scope?"}
  S2["Read the limit of core.liveConnections"]
  S3{"The limit is a count?"}
  S4[["Take a concurrency lease"]]
  S5{"The take succeeds?"}
  E1(["E1: continues"])
  E2(["E2: core.internal 500"])
  E3(["E3: continues"])
  E4(["E4: core.concurrency_limited 429"])
  E5(["E5: passed through"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"yes"| E3
  S5 -->|"limit reached"| E4
  S5 -->|"store fails"| E5
  click S4 href "take-a-concurrency-lease.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3,E5 neutral
  class E2,E4 err
  class S4 link
```

Links in the diagram: [Take a concurrency lease](take-a-concurrency-lease.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The session's scope is the deployment. | No answer is sent; the host gets a release that does nothing. | `packages/core/src/quotas/connection-slot.ts:22` |
| E2 | `core.internal` | The limit of `core.liveConnections` is not a count. | 500 with the message `The quota "core.liveConnections" is not a count.` | `packages/core/src/quotas/connection-slot.ts:25` |
| E3 | `continues` | The lease take succeeds. | No answer is sent; the host holds a release and gives it back once when the connection ends. | [connection-quota.test.ts](../../packages/transport-http/test/connection-quota.test.ts): "past core.liveConnections a stream is refused with core.concurrency_limited, and the stream the host counted for it is given back" |
| E4 | `core.concurrency_limited` | The tenant or backend already holds as many slots as the limit allows. | 429 with the header `retry-after` `1` and the error code in the body. | [connection-quota.test.ts](../../packages/transport-http/test/connection-quota.test.ts): "past core.liveConnections a stream is refused with core.concurrency_limited, and the stream the host counted for it is given back" |
| E5 | `passed through` | The control store fails during the take. | The store's error unchanged; the host's own slot is given back. | `packages/core/src/quotas/concurrency-leases.ts:150-152` |

<!-- src: packages/core/src/quotas/connection-slot.ts:22, packages/core/src/quotas/connection-slot.ts:25, packages/core/src/quotas/connection-slot.ts:26-31, packages/transport-http/test/connection-quota.test.ts:46, packages/transport-http/src/take-stream-slot.ts:17-25, packages/core/src/quotas/concurrency-leases.ts:150-152 -->

## Steps

- **S1** A session in the deployment scope holds no slot. Any other session is counted for its tenant, or for its backend when the call has backend scope.
- **S2** The limit comes from the quota cache, read fresh, for the session's app and scope.
- **S3** The limit of `core.liveConnections` must be a count.
- **S4** The lease take runs for the kind `connections`. The host first takes its own bounds per process; a refusal of the lease gives those back.
- **S5** A refused take keeps its own code, `core.concurrency_limited`, and the host's own refusal keeps `core.quota_exceeded`.

<!-- src: packages/core/src/quotas/connection-slot.ts:7-12, packages/core/src/quotas/connection-slot.ts:21-32, packages/transport-http/src/take-stream-slot.ts:4-26, packages/transport-http/test/connection-quota.test.ts:63 -->

## Settings and limits

- `core.liveConnections`: quota, default `1000`, in open streams and sockets; per tenant, or per backend for a backend-scope call.

<!-- src: packages/core/src/core-module/core-quotas.ts:17, packages/core/src/quotas/connection-slot.ts:27-31 -->

## Where to go next

- [Take a concurrency lease](take-a-concurrency-lease.md): how the count across processes is kept.
- [Keep the concurrency leases](keep-the-concurrency-leases.md): the pass that renews the leases.
- [Charge the request rate and slot](charge-the-request-rate-and-slot.md): the slot of an invocation or subscription.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
