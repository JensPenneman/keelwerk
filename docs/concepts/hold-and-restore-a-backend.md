# Hold and restore a backend

<!-- page: template=flow-page/1 head=a1eff492 -->

A tenant with an erasure left to run after a restore is held: its calls and jobs are refused with `core.unavailable` until the control ledger shows none left.

<!-- src: packages/core/src/control/restore-hold.ts:1-17, packages/core/src/control/create-restore-hold.ts:10-75 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A call or job reaches a tenant"])
  S1{"The run is in a tenant scope?"}
  S2{"The tenant is held?"}
  S3{"A read runs or one ran within a second?"}
  S4["Read the unfinished erasures of the tenant"]
  S5{"The tenant is still held?"}
  E1(["E1: continues"])
  E2(["E2: core.unavailable 503"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| S4
  S3 -->|"yes"| S5
  S4 --> S5
  S5 -->|"no"| E1
  S5 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The run is not in a tenant scope, or the tenant is not held, or the read lifted the hold. | No answer is sent here; a tenant that is not held passes without a read. | [create-restore-hold.test.ts](../../packages/core/src/control/create-restore-hold.test.ts): "a tenant that is not held passes without a read"; [create-restore-hold.test.ts](../../packages/core/src/control/create-restore-hold.test.ts): "the hold lifts once no unfinished erasure is left" |
| E2 | `core.unavailable` | The tenant is still held after the read, or the read failed. | 503: "This tenant is being restored: an erasure is run again before it is served." with `retryAfter` 1 second. | [create-restore-hold.test.ts](../../packages/core/src/control/create-restore-hold.test.ts): "a held tenant is refused with core.unavailable and the ledger is asked for that tenant"; [request-rate.test.ts](../../packages/testing/test/kernel/request-rate.test.ts): "a tenant held by a restore is refused before the rate, so the request takes no token" |

<!-- src: packages/core/src/control/check-restore-hold.ts:9-13, packages/core/src/control/create-restore-hold.ts:55-74, packages/core/src/control/restore-hold-refusal.ts:11-20, packages/core/src/control/create-restore-hold.test.ts:46, packages/core/src/control/create-restore-hold.test.ts:82, packages/core/src/control/create-restore-hold.test.ts:117, packages/testing/test/kernel/request-rate.test.ts:272 -->

## Steps

- **S1** At admission, `checkRestoreHold` looks at the scope of the call's target. A run in any other scope, or an invoker without a hold, passes.
- **S2** The hold starts with the tenants that have an unfinished erasure when the process starts: a restore made one run again, or it is still pending. Each process derives the same set from the control ledger.
- **S3** The ledger is read at most once a second of the runtime clock, with one read in flight per tenant. A request that arrives during a read waits for its answer.
- **S4** The read asks `control.ledger.unfinished` for the tenant. With no erasure left the tenant leaves the hold and a warning logs it. A failed read keeps the tenant held and is logged once per outage.
- **S5** The refusal is a `RestoreHoldRefusal`, which carries `retryAfter` of 1 second. An effect job or a deadline job of a held tenant is given back as a retry that uses no attempt.

<!-- src: packages/core/src/control/check-restore-hold.ts:9-13, packages/core/src/control/restore-hold.ts:1-8, packages/core/src/runtime/replay-ledger.ts:52-56, packages/core/src/control/create-restore-hold.ts:21-74, packages/core/src/worker/settle-held-job.ts:8-24, packages/core/src/worker/refusal-of-hold.ts:10-22 -->

## Settings and limits

- At most one read of a held tenant's erasures a second of the runtime clock (`1000` milliseconds); one read in flight per tenant.
- `retryAfter`: fixed, `1` second, on every refusal of a held tenant.

<!-- src: packages/core/src/control/create-restore-hold.ts:7-8, packages/core/src/control/restore-hold-refusal.ts:3-4 -->

## Where to go next

- [Run retention and re-enqueue unsettled effects](run-retention-and-reenqueue-effects.md): the effects of a restored scope.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
