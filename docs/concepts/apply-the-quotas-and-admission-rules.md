# Apply the quotas and admission rules

<!-- page: template=flow-page/1 head=a1eff492 -->

The invoker charges the request rate and the concurrency slot, then runs the admission rules that modules add; each has its own part page.

<!-- src: packages/core/src/invoker/stages/admit.ts:14-24, packages/core/src/invoker/stages/admission-checks.ts:12-17 -->

Reached from: [Flows](../flows/README.md), [Life of an action call](life-of-an-action-call.md), [Admit and check an action call](admit-and-check-an-action-call.md).

## Diagram

```mermaid
flowchart TD
  START(["The invoker admits a call"])
  S1[["Charge the request rate and slot"]]
  S2[["Run the admission rules"]]
  E1(["E1: continues"])
  START --> S1
  S1 --> S2
  S2 --> E1
  click S1 href "charge-the-request-rate-and-slot.md"
  click S2 href "run-the-admission-rules.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class S1,S2 link
```

Links in the diagram: [Charge the request rate and slot](charge-the-request-rate-and-slot.md), [Run the admission rules](run-the-admission-rules.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | Both part pages pass. | No answer is sent; the call goes on to [Check input and rights of a call](check-input-and-rights-of-a-call.md). | [create-invoker.test.ts](../../packages/core/src/invoker/create-invoker.test.ts): "an allowed call reaches execute, where a failure is redacted outside development" |

<!-- src: packages/core/src/invoker/stages/admit.ts:14-24, packages/core/src/invoker/create-invoker.test.ts:74 -->

## Steps

- **S1** The request rate is charged and a concurrency slot is taken; a full bucket or slot refuses the call.
- **S2** The admission rules of the modules run, then their charges are taken once; a refusal releases the slot.

<!-- src: packages/core/src/invoker/stages/admit.ts:14-24, packages/core/src/invoker/stages/admission-checks.ts:12-17 -->

## Settings and limits

No setting or fixed limit shapes this flow; the part pages list their own.

<!-- src: packages/core/src/invoker/stages/admit.ts:14-24 -->

## Where to go next

- [Charge the request rate and slot](charge-the-request-rate-and-slot.md): the request rate and the concurrency slot.
- [Run the admission rules](run-the-admission-rules.md): the rules that modules add, and their charges.
- [Check input and rights of a call](check-input-and-rights-of-a-call.md): the input is checked, then the rules decide the call.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
