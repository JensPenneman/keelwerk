# Answer a maybe request

<!-- page: template=flow-page/1 head=a1eff492 -->

A handler reaches an optional module through `ifPresent`, and the interpreter answers `undefined` when the module is absent.

<!-- src: packages/core/src/interpreter/answer-maybe.ts:6-15, packages/core/src/interpreter/build-maybe-accessor.ts:7-49 -->

Reached from: [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md).

An optional module is one the app may or may not include. The handler calls `ifPresent` with a function; the function runs only when the module is in the app.

## Diagram

```mermaid
flowchart TD
  START(["A handler calls ifPresent"])
  S1{"Module is in the app?"}
  S2["Call the function with the module's parts"]
  S3{"Function returned a request?"}
  S4{"Function returned a body?"}
  S5["Answer the request"]
  S6["Drive the body"]
  E1(["E1: continues"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"yes"| S5
  S3 -->|"no"| S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S6
  S5 --> E3
  S6 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The optional module is not in the app. | No answer is sent here; the answer is `undefined`. The function is not called and the unit is not touched. | [drive-handler.test.ts](../../packages/core/src/interpreter/drive-handler.test.ts): "ifPresent answers undefined without calling the function or the unit when the module is absent" |
| E2 | `continues` | The module is present and the function returns `undefined`. | No answer is sent here; the answer is `undefined`. | none |
| E3 | `continues` | The module is present and the function returns a request. | No answer is sent here; the answer is the answer of that request. | [drive-handler.test.ts](../../packages/core/src/interpreter/drive-handler.test.ts): "ifPresent answers the inner request when the module is selected" |
| E4 | `continues` | The module is present and the function returns a generator or a value. | No answer is sent here; the answer is what the interpreter's driver makes of it. | [drive-handler.test.ts](../../packages/core/src/interpreter/drive-handler.test.ts): "ifPresent drives a generator when the function returns one" |

<!-- src: packages/core/src/interpreter/answer-maybe.ts:10-15, packages/core/src/interpreter/build-maybe-accessor.ts:20-47, packages/core/src/interpreter/drive-handler.test.ts:99, packages/core/src/interpreter/drive-handler.test.ts:120, packages/core/src/interpreter/drive-handler.test.ts:133 -->

## Steps

- **S1** The accessor knows at build time whether the module is selected. If it is not, the request carries `present` set to false.
- **S2** The function gets the module's loads or services. Without the optional module, the direct members are absent and only `ifPresent` exists.
- **S3** A request returned by the function becomes the inner request.
- **S4** Any other result is kept beside the request as its body. A body of `undefined` has nothing to drive.
- **S5** The inner request is answered in the same context, so every rule of its kind applies.
- **S6** The body goes through the [driver of drafts](answer-a-draft-with-the-interpreter.md), and its requests are answered in the same context.

<!-- src: packages/core/src/interpreter/build-maybe-accessor.ts:19-47, packages/core/src/interpreter/answer-maybe.ts:10-15, packages/core/src/interpreter/maybe-body.ts:3-9, packages/core/src/interpreter/build-load-constructors.test.ts:52 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/interpreter/answer-maybe.ts:10-15 -->

## Where to go next

- [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md): how every request reaches its answerer.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
