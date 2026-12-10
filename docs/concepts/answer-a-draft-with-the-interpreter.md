# Answer a draft with the interpreter

<!-- page: template=flow-page/1 head=a1eff492 -->

A handler never reads or writes itself: it returns a draft, and the interpreter answers each request in it until the draft is done.

<!-- src: packages/core/src/interpreter/drive-handler.ts:37-71, packages/core/src/interpreter/dispatch-request.ts:5-33 -->

Reached from: [Read rows with a generated action](read-rows-with-a-generated-action.md), [Life of an action call](life-of-an-action-call.md).

A draft is what a handler returns: a plain value, one request, or a generator that yields requests. A request asks the interpreter for something the handler may not do itself, such as a load of rows.

## Diagram

```mermaid
flowchart TD
  START(["A handler returns its draft"])
  S1{"Draft is a promise?"}
  S2{"Draft is an async generator?"}
  S3{"Draft is a request?"}
  S4["Send it to the answerer of its kind"]
  S5{"Draft is a generator?"}
  S6{"Generator finished?"}
  S7{"Yielded value is a request?"}
  S8["Send it to the answerer of its kind"]
  S9{"The answer failed?"}
  S10["Resume the generator with the answer"]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  E6(["E6: core.request_not_allowed 500"])
  E7(["E7: passed through"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> E3
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"yes"| E5
  S6 -->|"no"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 --> S9
  S9 -->|"yes"| E7
  S9 -->|"no"| S10
  S10 --> S6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E4,E5,E7 neutral
  class E1,E2,E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The handler returns a promise. | 500: "a promise is not allowed here: handlers are pure and never async". The rejection of the promise is ignored. | [drive-handler.test.ts](../../packages/core/src/interpreter/drive-handler.test.ts): "a promise is refused with core.request_not_allowed" |
| E2 | `core.request_not_allowed` | The handler returns an async generator. | 500: "an async generator is not allowed here: handlers are pure and never async". | [drive-handler.test.ts](../../packages/core/src/interpreter/drive-handler.test.ts): "an async generator is refused" |
| E3 | `continues` | The handler returns a request; its answer is the output. | No answer is sent here; the output goes on with the call. | [drive-handler.test.ts](../../packages/core/src/interpreter/drive-handler.test.ts): "a returned request is answered and its answer is the output" |
| E4 | `continues` | The handler returns a value that is neither a request nor a generator. | No answer is sent here; the value is the output. | [drive-handler.test.ts](../../packages/core/src/interpreter/drive-handler.test.ts): "a plain handler returns its value" |
| E5 | `continues` | The generator finishes. | No answer is sent here; its return value is the output. | [drive-handler.test.ts](../../packages/core/src/interpreter/drive-handler.test.ts): "a generator is answered request by request, in yield order"; "nested yield* delegates through helper generators" |
| E6 | `core.request_not_allowed` | The generator yields a value that is no request, such as a bare `yield`. | 500: "a yield is not allowed here: only a request may be yielded, with `yield*`". The generator is closed. | [drive-handler.test.ts](../../packages/core/src/interpreter/drive-handler.test.ts): "a bare yield is refused and closes the generator"; "a yielded plain object is refused" |
| E7 | `passed through` | The answerer of a request throws. | The error of the answer, unchanged. The generator is closed and never sees the error. | [drive-handler.test.ts](../../packages/core/src/interpreter/drive-handler.test.ts): "a failed answer aborts the invocation and never throws into the generator" |

<!-- src: packages/core/src/interpreter/drive-handler.ts:44-71, packages/core/src/interpreter/refuse-request.ts:8-15, packages/core/src/interpreter/drive-handler.test.ts:47, packages/core/src/interpreter/drive-handler.test.ts:53, packages/core/src/interpreter/drive-handler.test.ts:59, packages/core/src/interpreter/drive-handler.test.ts:70, packages/core/src/interpreter/drive-handler.test.ts:169, packages/core/src/interpreter/drive-handler.test.ts:174, packages/core/src/interpreter/drive-handler.test.ts:179, packages/core/src/interpreter/drive-handler.test.ts:192, packages/core/src/interpreter/drive-handler.test.ts:199, packages/core/src/interpreter/drive-handler.ts:45-47, packages/core/src/interpreter/drive-handler.ts:49-50, packages/core/src/interpreter/drive-handler.ts:52, packages/core/src/interpreter/drive-handler.ts:53, packages/core/src/interpreter/drive-handler.ts:70, packages/core/src/interpreter/drive-handler.ts:57-59, packages/core/src/interpreter/drive-handler.ts:62-67 -->

## Steps

- **S1** A promise is refused at once, and its own rejection is swallowed so no unhandled rejection is left.
- **S2** A handler is pure, so an async generator is refused the same way.
- **S3** A value is a request when its `kind` is one of `load`, `maybe`, `ask`, `all`, `flag`, `id`, `random`, `secret`, `compute`, `perform` and it can be iterated.
- **S4** The request goes to the answerer of its kind. An error of the answer is thrown as it is.
- **S5** A generator has `next`, `return` and an iterator. Any other value is the output.
- **S6** The generator is stepped until it reports it is done; its return value is the output.
- **S7** Each yielded value must be a request; a handler delegates with `yield*`.
- **S8** The request is dispatched by its `kind`. `all` answers its members one after the other, in order; each must be a request, else `core.request_not_allowed`.
- **S9** A failed answer closes the generator and ends the invocation.
- **S10** The answer is the value of the `yield*` expression, and the generator runs on.

<!-- src: packages/core/src/interpreter/drive-handler.ts:45-70, packages/core/src/interpreter/is-request.ts:3-26, packages/core/src/interpreter/dispatch-request.ts:11-32, packages/core/src/interpreter/answer-all.ts:12-22 -->

The answerers of the kinds have their own pages:

- `ask`: [Answer an ask request](answer-an-ask-request.md).
- `maybe`: [Answer a maybe request](answer-a-maybe-request.md).
- `load`: [Check load visibility and authority](check-load-visibility-and-authority.md), then [Answer a load by its operation](answer-a-load-by-its-operation.md) or [Answer a query load](answer-a-query-load.md).
- `compute`: [Answer a compute request](answer-a-compute-request.md).
- `flag`: [Answer a flag request](answer-a-flag-request.md).
- `id`: [Answer an id request](answer-an-id-request.md).
- `random` and `perform`: [Answer a random or a perform request](answer-a-random-or-a-perform-request.md).
- `secret`: [Issue and reveal a secret](issue-and-reveal-a-secret.md) and [Verify a secret token](verify-a-secret-token.md).

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/interpreter/drive-handler.ts:44-71 -->

## Where to go next

- [Answer an ask request](answer-an-ask-request.md): a handler asks a query of a dependency.
- [Check load visibility and authority](check-load-visibility-and-authority.md): a handler loads rows.
- [Answer a compute request](answer-a-compute-request.md): a handler hashes or verifies a password.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
