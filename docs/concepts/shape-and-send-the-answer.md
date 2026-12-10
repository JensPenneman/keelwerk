# Shape and send the answer

<!-- page: template=flow-page/1 head=a1eff492 -->

The invoker shapes the output to what the caller may see, maps it to the caller's API version and the host sends the envelope.

<!-- src: packages/core/src/invoker/create-invoker.ts:155-190, packages/transport-http/src/invoke-one.ts:81-117 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Write rows, events and reactions](write-rows-events-and-reactions.md), [Run and answer an action call](run-and-answer-an-action-call.md).

## Diagram

```mermaid
flowchart TD
  START(["A call's output reaches shape"])
  S1{"Is the output an accepted receipt?"}
  S2{"Row form or page form?"}
  S3{"Row in the caller's read plan?"}
  S4{"Is the call a query?"}
  S5["Answer the row reference"]
  S6{"Development or tests?"}
  S7{"Items list present?"}
  S8{"Row outside the read plan?"}
  S9{"Development or tests?"}
  S10["Drop the row and report it"]
  S11["Translate output to the caller's version"]
  S12{"Stage threw an undeclared error?"}
  S13{"Accepted receipt?"}
  E1(["E1: core.not_found 404"])
  E2(["E2: core.row_outside_plan 500"])
  E3(["E3: core.internal 500"])
  E4(["E4: core.internal 500"])
  E5(["E5: ok 200"])
  E6(["E6: ok, accepted 202"])
  START --> S1
  S1 -->|"yes"| S13
  S1 -->|"no"| S2
  S2 -->|"row"| S3
  S2 -->|"page"| S7
  S3 -->|"yes"| S11
  S3 -->|"no"| S4
  S4 -->|"no"| S5
  S4 -->|"yes"| S6
  S5 --> S11
  S6 -->|"no"| E1
  S6 -->|"yes"| E2
  S7 -->|"no"| E3
  S7 -->|"yes"| S8
  S8 -->|"no"| S11
  S8 -->|"yes"| S9
  S9 -->|"yes"| E2
  S9 -->|"no"| S10
  S10 --> S11
  S11 --> S12
  S12 -->|"yes"| E4
  S12 -->|"no"| S13
  S13 -->|"yes"| E6
  S13 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5,E6 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.not_found` | A query's single output row lies outside the caller's read plan, in production. | 404 with the message `"<ref>" found nothing you may see.` | [shape.test.ts](../../packages/core/src/invoker/stages/shape.test.ts): "production answers not_found for a lone row outside the plan" |
| E2 | `core.row_outside_plan` | A query's output row lies outside the caller's read plan, in development or tests. | 500, in development and tests only; production drops the row and reports it. | [shape.test.ts](../../packages/core/src/invoker/stages/shape.test.ts): "tests and development fail a row outside the plan"; [invoker-shape.test.ts](../../packages/testing/test/kernel/invoker-shape.test.ts): "development and tests fail a row outside the caller read plan" |
| E3 | `core.internal` | A page output has no `items` list. | 500; the public audience gets `Internal server error.`, another audience the message. | [shape.test.ts](../../packages/core/src/invoker/stages/shape.test.ts): "a page whose items are not a list is internal" |
| E4 | `core.internal` | A stage throws an error that is neither core nor declared. | 500 with `An internal error occurred.` outside development; the original message in development. | [invoker-limits.test.ts](../../packages/testing/test/kernel/invoker-limits.test.ts): "outside development an undeclared exception is a redacted internal error"; [errors.test.ts](../../packages/transport-http/test/errors.test.ts): "turns a thrown error into a redacted internal answer" |
| E5 | `ok` | The output is shaped and translated, and the call is not an accepted command. | 200 with `{ ok: true, value }`; the value is in the caller's API version. | [protocol.test.ts](../../packages/transport-http/test/protocol.test.ts): "invokes an action through host.fetch and echoes the version and request id" |
| E6 | `ok, accepted` | The call is an asynchronous command that was accepted with a receipt. | 202 with the receipt as `value`; header `preference-applied: respond-async`. | [protocol.test.ts](../../packages/transport-http/test/protocol.test.ts): "answers 202 with the receipt as the value for an accepted command" |

<!-- src: packages/core/src/invoker/stages/shape.ts:224-228, packages/core/src/invoker/stages/shape.ts:234-239, packages/core/src/authorization/check-row-in-plan.ts:34-49, packages/core/src/invoker/map-unknown-error.ts:12-26, packages/core/src/errors/core-error-codes.ts:167, packages/core/src/invoker/create-invoker.ts:220-227, packages/core/src/invoker/create-invoker.ts:181-190, packages/transport-http/src/invoke-one.ts:81-117, packages/core/src/invoker/stages/shape.test.ts:71, packages/core/src/invoker/stages/shape.test.ts:99, packages/core/src/invoker/stages/shape.test.ts:121, packages/testing/test/kernel/invoker-shape.test.ts:61, packages/testing/test/kernel/invoker-limits.test.ts:205, packages/transport-http/test/errors.test.ts:99, packages/transport-http/test/protocol.test.ts:13, packages/transport-http/test/protocol.test.ts:148 -->

## Steps

- **S1** An accepted command's output is neither shaped nor translated; the output is the answer.
- **S2** Otherwise shaping runs in the row form (`rowOf(entity)`, also a command with no declared output on an entity's mount) or the page form (`pageOf(entity)`).
- **S3** In the row form a replayed reference is returned as it is. A row in the read plan is shaped and loses the fields its plan does not reveal.
- **S4** In the row form, a query's row falls to the not-found path; a command's row is answered by reference.
- **S5** A command answers the reference `{entity, id, version}`, or the replay reference when present, and still succeeds.
- **S6** In production the row is dropped and reported; a lone row then answers E1. In development and tests the check throws E2 before that.
- **S7** A page output without an `items` list is `core.internal` (E3).
- **S8** A row of a page is checked against the caller's read plan.
- **S9** In development and tests the row check throws E2 and does not filter the page.
- **S10** In production the row is dropped and reported; the page becomes shorter. Masked fields are listed sorted in `$masked`, absent when none.
- **S11** The shaped output is translated to the caller's API version. In the invoker, `complete` and `reportDecision` then run, before the host builds the answer.
- **S12** An error from any stage that is neither core nor declared becomes `core.internal` (E4); its original is kept as cause. `translateError` gives errors the caller's version.
- **S13** An accepted receipt answers 202 with `value` and `receipt` and the header `preference-applied: respond-async`; any other success answers 200 with `keepMasked` and `toWire` of the output.

<!-- src: packages/core/src/invoker/create-invoker.ts:155-190, packages/core/src/invoker/stages/shape.ts:222-248, packages/core/src/invoker/stages/translate.ts:17-25, packages/core/src/invoker/create-invoker.ts:220-227, packages/core/src/invoker/create-invoker.ts:238-258, packages/core/src/invoker/map-unknown-error.ts:12-26, packages/transport-http/src/invoke-one.ts:81-117, packages/transport-http/src/invoke-endpoint.ts:18-25, packages/transport-http/src/error-response.ts:18-30, packages/core/src/registry/action-entry-of.ts:139-152, packages/core/src/invoker/stages/entity-output-of.ts:18-29, packages/core/src/authorization/mask-row.ts:11-29, packages/core/src/invoker/stages/shape.ts:72-77, packages/core/src/invoker/stages/shape.test.ts:113-120 -->

## Settings and limits

- `environment`: runtime option, `development`, `test` or `production`; when unset, the `NODE_ENV` value of the runtime's `env` option decides: `development` or `test`, else `production`.

<!-- src: packages/core/src/authorization/check-row-in-plan.ts:34-49, packages/core/src/invoker/map-unknown-error.ts:20-25, packages/core/src/runtime/runtime-options.ts:20, packages/core/src/runtime/runtime-environment.ts:9-12, packages/core/src/runtime/start-runtime.ts:57 -->

## Where to go next

- [Life of an action call](life-of-an-action-call.md): every stage of a call, from the start to the answer.
- [Run and answer an action call](run-and-answer-an-action-call.md): the part this page belongs to.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
