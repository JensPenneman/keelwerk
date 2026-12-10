# Run the admission rules

<!-- page: template=flow-page/1 head=a1eff492 -->

The admission rules that modules add run over the call, then their charges are validated and taken once.

<!-- src: packages/core/src/admission/run-admission.ts:60-144, packages/core/src/admission/token-bucket-policy.ts:16-36 -->

Reached from: [Apply the quotas and admission rules](apply-the-quotas-and-admission-rules.md), [Life of an action call](life-of-an-action-call.md), [Charge the request rate and slot](charge-the-request-rate-and-slot.md).

## Diagram

```mermaid
flowchart TD
  START(["The rate and slot have passed"])
  S1{"Next fill is an admission rule?"}
  S2{"Rule refuses the call?"}
  S3{"More fills to run?"}
  S4{"Every charge is well formed?"}
  S5{"Charges have a wait?"}
  E1(["E1: core.internal 500"])
  E2(["E2: an error code"])
  E3(["E3: core.internal 500"])
  E4(["E4: core.rate_limited 429"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| S1
  S3 -->|"no"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| E5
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
| E1 | `core.internal` | A fill of `core.invocationMiddleware` is not an admission rule. | 500 with the message `A fill of core.invocationMiddleware by "<module>" is not an admission rule.` | `packages/core/src/admission/run-admission.ts:92-98` |
| E2 | an error code | An admission rule of a module refuses the call, and the module chooses the code. | The module's own error, as the rule threw it: its status, code and message. | `packages/core/src/admission/run-admission.ts:104` |
| E3 | `core.internal` | A charge has no positive capacity or refill rate, or a cost below zero or above the capacity. | 500 with "An admission rule returned a bucket without a positive capacity and refill rate, or with a cost below zero or above the capacity." | `packages/core/src/admission/token-bucket-policy.ts:27-33` |
| E4 | `core.rate_limited` | A charge of an admission rule cannot be paid now, so it must wait. | 429 with `retryAfter`, rounded up, and the message "Too many requests." | `packages/core/src/admission/run-admission.ts:135-142` |
| E5 | `continues` | Every rule allows the call and every charge is paid. | No answer is sent; the call goes on to [Check input and rights of a call](check-input-and-rights-of-a-call.md). | [create-invoker.test.ts](../../packages/core/src/invoker/create-invoker.test.ts): "an allowed call reaches execute, where a failure is redacted outside development" |

<!-- src: packages/core/src/admission/run-admission.ts:92-98, packages/core/src/admission/run-admission.ts:104, packages/core/src/admission/token-bucket-policy.ts:27-33, packages/core/src/admission/run-admission.ts:118, packages/core/src/admission/run-admission.ts:135-142, packages/core/src/invoker/create-invoker.test.ts:74 -->

## Steps

- **S1** Each fill of `core.invocationMiddleware` must be an admission rule. A call with no target runs no fill.
- **S2** A rule that refuses throws its own error; the rules run in one read-only unit of the scope.
- **S3** The loop of S1 and S2 runs over every fill, in order, before any charge is taken.
- **S4** The charges of all rules are validated: the `admit` charges when they are taken, the failure-only charges at once.
- **S5** The `admit` charges are taken in one short unit and a failure-only bucket is read without taking; a wait of either refuses the call and releases the slot.

<!-- src: packages/core/src/admission/run-admission.ts:60-144, packages/core/src/admission/token-bucket-policy.ts:16-36, packages/core/src/invoker/create-invoker.ts:228-237 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/admission/run-admission.ts:60-144 -->

## Where to go next

- [Check input and rights of a call](check-input-and-rights-of-a-call.md): the input is checked, then the rules decide the call.
- [Charge the request rate and slot](charge-the-request-rate-and-slot.md): the request rate and the concurrency slot.
- [Apply the quotas and admission rules](apply-the-quotas-and-admission-rules.md): the stage this page belongs to.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Charge the failure buckets](charge-the-failure-buckets.md): how the failure-only charges are taken after the outcome.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
