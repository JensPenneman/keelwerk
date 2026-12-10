# Charge the request rate and slot

<!-- page: template=flow-page/1 head=a1eff492 -->

The invoker takes a token from each request-rate bucket and a slot of the concurrency limit, and refuses a call that finds one empty or full.

<!-- src: packages/core/src/quotas/request-rate-admission.ts:57-106, packages/core/src/quotas/admission-slot.ts:14-36 -->

Reached from: [Apply the quotas and admission rules](apply-the-quotas-and-admission-rules.md), [Life of an action call](life-of-an-action-call.md), [Admit and check an action call](admit-and-check-an-action-call.md).

## Diagram

```mermaid
flowchart TD
  START(["The invoker admits a call"])
  S1{"Request rate applies?"}
  S2{"Every rate limit is a rate?"}
  S3{"Each rate bucket has a token?"}
  S4{"Slot applies to the call?"}
  S5{"Slot limit is a count?"}
  S6{"Slot is free?"}
  E1(["E1: core.rate_limited 429"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.concurrency_limited 429"])
  E4(["E4: core.internal 500"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S4
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| E5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E3
  S6 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.rate_limited` | A request-rate bucket is empty: the principal, class or tenant bucket. | 429 with `retryAfter`, rounded up, and the message "Too many requests." | [request-rate-admission.test.ts](../../packages/core/test/quotas/request-rate-admission.test.ts): "a refusal is rate_limited core.rate_limited with retryAfter rounded up" |
| E2 | `core.internal` | A request-rate limit is not a rate. | 500 with the message `The quota "<ref>" is not a rate.` | [request-rate-admission.test.ts](../../packages/core/test/quotas/request-rate-admission.test.ts): "a dimension whose limit is not a rate is internal" |
| E3 | `core.concurrency_limited` | No slot is free, or a take waiting in the queue is refused. | 429 with `retryAfter` `1` and the message "Too many invocations, subscriptions or connections are open." | [concurrency-leases.test.ts](../../packages/core/src/quotas/concurrency-leases.test.ts): "a take past the limit of the deployment is refused, and is admitted again once the holder has lowered its lease" |
| E4 | `core.internal` | The limit of a slot dimension is not a count. | 500 with the message `The quota "<dimension>" is not a count.` | `packages/core/src/quotas/admission-slot.ts:30` |
| E5 | `continues` | The rate and the slot pass, or do not apply. | No answer is sent; the call goes on to [Run the admission rules](run-the-admission-rules.md). | `packages/core/src/quotas/request-rate-admission.ts:98-99, packages/core/src/quotas/admission-slot.ts:20-21, packages/core/src/quotas/admission-slot.ts:31-36` |

<!-- src: packages/core/src/quotas/request-rate-admission.ts:84-87, packages/core/src/quotas/request-rate-admission.ts:98-106, packages/core/src/quotas/admission-slot.ts:29-30, packages/core/src/quotas/concurrency-leases.ts:43-50, packages/core/src/quotas/concurrency-leases.ts:186, packages/core/test/quotas/request-rate-admission.test.ts:248, packages/core/test/quotas/request-rate-admission.test.ts:284, packages/core/src/quotas/concurrency-leases.test.ts:9 -->

## Steps

- **S1** The request rate is skipped for a job, for the deployment scope, when no quota is set and when the target is null.
- **S2** Each bucket's limit must be a rate: the principal bucket, the class bucket and the tenant bucket `core.requestRate`. A system principal has no principal bucket.
- **S3** One token is taken from each bucket in turn. Anonymous callers are charged per client address (IPv6 by its /64), else to one shared bucket.
- **S4** A slot applies to a call with a target outside the deployment scope that is neither a job nor a dry run.
- **S5** A subscription takes `core.liveSubscriptions`, any other call `core.concurrentInvocations`; the limit must be a count.
- **S6** A full limit refuses the call with `retryAfter` `1`.

<!-- src: packages/core/src/invoker/stages/admit.ts:14-24, packages/core/src/invoker/stages/admission-checks.ts:12-17, packages/core/src/quotas/request-rate-admission.ts:57-60, packages/core/src/quotas/request-rate-admission.ts:68-106, packages/core/src/quotas/request-rate-admission.ts:28-41, packages/core/src/quotas/admission-slot.ts:14-36, packages/core/src/quotas/admission-slot.ts:18-26, packages/core/test/quotas/request-rate-admission.test.ts:145, packages/core/test/quotas/request-rate-admission.test.ts:154 -->

## Settings and limits

- `core.requestRate`: quota, default `6000/1m`, in requests per minute; the bucket of the tenant.
- `core.principalRequestRate`: quota, default `1200/1m`, in requests per minute; the bucket of each principal.
- `core.commandRate` `3000/1m`, `core.queryRate` `6000/1m` and `core.subscribeRate` `600/1m`: quotas, in requests per minute; the buckets of commands, queries and subscriptions.
- `core.concurrentInvocations`: quota, default `100`, in open invocations; the backend for a backend-scope action, else the tenant.
- `core.liveSubscriptions`: quota, default `1000`, in open subscriptions; the backend for a backend-scope action, else the tenant.

<!-- src: packages/core/src/core-module/core-quotas.ts:8-14, packages/core/src/quotas/admission-slot.ts:27-36, packages/core/src/quotas/request-rate-admission.ts:18-22, packages/core/src/quotas/request-rate-admission.ts:68-78 -->

## Where to go next

- [Run the admission rules](run-the-admission-rules.md): the rules that modules add, and their charges.
- [Take a concurrency lease](take-a-concurrency-lease.md): how the slot is counted across processes.
- [Hold a connection slot](hold-a-connection-slot.md): the slot of a stream or socket.
- [Apply the quotas and admission rules](apply-the-quotas-and-admission-rules.md): the stage this page belongs to.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
