# Answer a random or a perform request

<!-- page: template=flow-page/1 head=a1eff492 -->

A decision asks for random bytes from the system generator; an inline effect is never answered here.

<!-- src: packages/core/src/interpreter/answer-random.ts:5-26, packages/core/src/interpreter/answer-perform.ts:5-11 -->

Reached from: [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md).

A request of kind `random` asks for a number of random bytes. A request of kind `perform` asks to run an effect inline.

## Diagram

```mermaid
flowchart TD
  START(["A handler yields random or perform"])
  S1{"Request is random?"}
  S2{"Part is a read or a source?"}
  S3{"Byte count is an integer from 1 to 1024?"}
  S4["Draw bytes and record them"]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: continues"])
  E4(["E4: core.request_not_allowed 500"])
  START --> S1
  S1 -->|"no"| E4
  S1 -->|"yes"| S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | A part of form `read` or `source` asks for random bytes. | 500: "random is not allowed here: a" form "may not request random values". | [run-read-refusals.test.ts](../../packages/testing/test/kernel/run-read-refusals.test.ts): "%s fails with core.request_not_allowed" |
| E2 | `core.request_not_allowed` | The byte count is not an integer from 1 to 1024. | 500: "the byte count must be an integer from 1 to 1024". | none |
| E3 | `continues` | The form may ask and the count is valid. | No answer is sent here; the answer is the bytes. They are recorded in the decision record as base64url. | none |
| E4 | `core.request_not_allowed` | The request is of kind `perform`. | 500: "perform is not allowed here: an inline effect runs only in prepare". | [run-command-prepare.test.ts](../../packages/testing/test/kernel/run-command-prepare.test.ts): "a perform request fails with core.request_not_allowed and nothing is stored" |

<!-- src: packages/core/src/interpreter/answer-random.ts:9-26, packages/core/src/interpreter/answer-perform.ts:6-11, packages/core/src/interpreter/refuse-request.ts:8-15, packages/testing/test/kernel/run-read-refusals.test.ts:19, packages/testing/test/kernel/run-command-prepare.test.ts:35 -->

## Steps

- **S1** Each kind has its own answerer; this page shows both. `perform` is answered by the prepare step of a command, so every other form that reaches this answerer is refused.
- **S2** The form is the kind of part that yields the request: `decide`, `prepare`, `read`, `react` or `source`.
- **S3** The count must be a whole number; 1024 is the greatest.
- **S4** The bytes come from `crypto.getRandomValues`, and the bytes are recorded in the decision record.

<!-- src: packages/core/src/interpreter/answer-random.ts:5-26, packages/core/src/interpreter/answer-perform.ts:5-11, packages/core/src/kernel/answer-context.ts:28-29 -->

## Settings and limits

- At most `1024` bytes in one random request.

<!-- src: packages/core/src/interpreter/answer-random.ts:5-6 -->

## Where to go next

- [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md): how every request reaches its answerer.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
