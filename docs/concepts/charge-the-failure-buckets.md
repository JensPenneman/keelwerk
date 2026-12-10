# Charge the failure buckets

<!-- page: template=flow-page/1 head=a1eff492 -->

After a call ends with an error its action declares, the failure-only buckets of the admission rules are charged, so a failed attempt counts although its own unit rolled back.

<!-- src: packages/core/src/admission/charge-failure-buckets.ts:14-33, packages/core/src/invoker/create-invoker.ts:228-237 -->

Reached from: [Run the admission rules](run-the-admission-rules.md), [Apply the quotas and admission rules](apply-the-quotas-and-admission-rules.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A call has its outcome"])
  S1{"Failed with an error the action declares?"}
  S2{"Admission left failure-only charges?"}
  S3{"Charges taken in a short unit?"}
  E1(["E1: nothing to do"])
  E2(["E2: nothing to do"])
  E3(["E3: done"])
  E4(["E4: gave up"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3 ok
  class E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `nothing to do` | The call succeeded, or it failed with an error the action does not declare, such as a validation error. | No HTTP answer from this flow. Nothing is charged. | [admission.test.ts](../../packages/testing/test/kernel/admission.test.ts): "a failure-only bucket counts declared failures, not successes or undeclared failures" |
| E2 | `nothing to do` | The admission rules named no failure-only charge. | No HTTP answer from this flow. Nothing is charged. | `packages/core/src/admission/charge-failure-buckets.ts:24` |
| E3 | `done` | The charges are taken. | No HTTP answer from this flow. Each bucket loses its cost; the answer of the call is unchanged. An exhausted bucket refuses the next attempt. | [admission.test.ts](../../packages/testing/test/kernel/admission.test.ts): "a failure-only bucket counts declared failures, not successes or undeclared failures"; "an exhausted failure-only bucket refuses the next attempt before the action runs" |
| E4 | `gave up` | Taking the charges fails, for example because the store cannot be reached. | No HTTP answer from this flow. A warning "failure buckets could not be charged" is logged with the action and the message. The answer of the call stands. | `packages/core/src/admission/charge-failure-buckets.ts:27-32` |

<!-- src: packages/core/src/admission/charge-failure-buckets.ts:24, packages/core/src/admission/charge-failure-buckets.ts:25-32, packages/core/src/admission/take-charges.ts:25-51, packages/testing/test/kernel/admission.test.ts:137, packages/testing/test/kernel/admission.test.ts:155 -->

## Steps

- **S1** Only an error that the action lists in its `errors` is charged.
- **S2** The charges come from the `onDeclaredError` part of each admission rule's answer. Admission checks their numbers before the action runs.
- **S3** The charges are taken in one short read-write unit of the call's scope, in hash order so two calls never lock the same buckets in opposite orders. Taking never changes the outcome.

<!-- src: packages/core/src/admission/charge-failure-buckets.ts:5-13, packages/core/src/admission/run-admission.ts:98-100, packages/core/src/admission/take-charges.ts:17-24, packages/core/src/invoker/create-invoker.ts:228-237 -->

## Settings and limits

No setting or fixed limit shapes this flow. The capacity, refill rate and cost of each bucket come from the admission rule that names it.

<!-- src: packages/core/src/admission/token-bucket-policy.ts:16-36 -->

## Where to go next

- [Run the admission rules](run-the-admission-rules.md): how the charges are collected and checked before the action.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
