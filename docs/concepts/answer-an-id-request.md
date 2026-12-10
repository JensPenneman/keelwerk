# Answer an id request

<!-- page: template=flow-page/1 head=a1eff492 -->

A command asks for the id of a new row; the interpreter mints a UUID version 7, records it and answers it, and a query or source may not ask.

<!-- src: packages/core/src/interpreter/answer-id.ts:6-14, packages/core/src/interpreter/create-request-answerer.ts:61 -->

Reached from: [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md), [Life of an action call](life-of-an-action-call.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

An id request is made by `ctx.newId(entity)`. A handler asks for the id before it writes the row, so the decision and its replay hold the same id.

## Diagram

```mermaid
flowchart TD
  START(["A handler yields an id request"])
  S1[["Answer a draft with the interpreter"]]
  S2{"Part form is read or source?"}
  S3["Mint a UUID version 7"]
  S4["Record the id with its entity"]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 --> S4
  S4 --> E2
  click S1 href "answer-a-draft-with-the-interpreter.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2 neutral
  class E1 err
  class S1 link
```

Links in the diagram: [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The part that asks is a query (form `read`) or a source (form `source`). | 500: "id is not allowed here: a read may not request ids", or the same with `source`. | [run-read-refusals.test.ts](../../packages/testing/test/kernel/run-read-refusals.test.ts): "%s fails with core.request_not_allowed" |
| E2 | `continues` | The part is any other form. | No answer is sent here; the handler gets the new id as text. | [run-command.test.ts](../../packages/testing/test/kernel/run-command.test.ts): "addBook stores the row, the created event and a completed receipt" |

<!-- src: packages/core/src/interpreter/answer-id.ts:8-10, packages/core/src/interpreter/refuse-request.ts:8-15, packages/testing/test/kernel/run-read-refusals.test.ts:19, packages/core/src/interpreter/answer-id.ts:11-13, packages/testing/test/kernel/run-command.test.ts:7, packages/testing/test/kernel/run-command.test.ts:36 -->

## Steps

- **S1** The request reaches the answerer of its kind from the draft loop.
- **S2** The forms that may ask are `decide`, `prepare` and `react`. A query never writes, so it has no use for a new id. The read context offers no `newId` at all; only a hand-built request reaches this check.
- **S3** The id is a lower-case UUID version 7, minted by the one function that mints ids.
- **S4** The record of the decision holds `kind: id`, the entity and the value. A replay of the decision answers the same id from this record.

<!-- src: packages/core/src/interpreter/dispatch-request.ts:21-28, packages/core/src/kernel/answer-context.ts:24-25, packages/testing/test/kernel/run-read-refusals.test.ts:55-73, packages/core/src/ids/new-uuid-v7.ts:3-6, packages/core/src/interpreter/answer-id.ts:12, packages/testing/test/kernel/run-command.test.ts:34-36, packages/core/src/replay/replay-answerers.ts:52-61 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/interpreter/answer-id.ts:7-14 -->

## Where to go next

- [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md): how the request reaches this answerer.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
