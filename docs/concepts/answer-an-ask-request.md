# Answer an ask request

<!-- page: template=flow-page/1 head=a1eff492 -->

A handler asks a query of its own module or of a dependency, and the interpreter runs it inside the same unit, gated as the caller.

<!-- src: packages/core/src/interpreter/answer-ask.ts:15-83 -->

Reached from: [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md).

A request of kind `ask` names an action by its id and gives its input. The answer is the output of that query's handler.

## Diagram

```mermaid
flowchart TD
  START(["A handler asks a query"])
  S1{"Id is an action of the app?"}
  S2{"Action is a plain query?"}
  S3{"Asker owns it or depends on its module?"}
  S4{"Rules allow the caller?"}
  S5{"Action scope reachable from this unit?"}
  S6["Run the query handler as its module"]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: core.request_not_allowed 500"])
  E4(["E4: core.forbidden 403"])
  E5(["E5: core.request_not_allowed 500"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E6 neutral
  class E1,E2,E3,E5 err
  class E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The id is no action of this app. | 500: `ask` "is not an action of this app". | none |
| E2 | `core.request_not_allowed` | The action is not a query, or is a generated action. | 500: "is not a query a part may ask". | [run-read.test.ts](../../packages/testing/test/kernel/run-read.test.ts): "refuses a reference that is not a query of the app" |
| E3 | `core.request_not_allowed` | The query belongs to a module that is neither the asker nor one it requires or lists as optional. | 500: "is not a query of" the asker "or a dependency of it". | [run-read.test.ts](../../packages/testing/test/kernel/run-read.test.ts): "refuses a query of a module that is not the asker or one of its dependencies" |
| E4 | `core.forbidden` | The rules do not allow the caller's principal to call the query with this input. | 403, with no rules listed. | [run-read.test.ts](../../packages/testing/test/kernel/run-read.test.ts): "is forbidden for a principal the gate does not allow" |
| E5 | `core.request_not_allowed` | The query runs in a scope the unit does not reach, such as a tenant query asked from a backend unit. | 500: the query "runs in" its scope, "which a" unit level "unit does not reach". | [run-read-scopes.test.ts](../../packages/testing/test/kernel/run-read-scopes.test.ts): "the asked backend query does not reach a tenant entity" |
| E6 | `continues` | The query's handler is driven to its output in the same unit, or in a read-only snapshot of the backend. | No answer is sent here; the output is the answer of the request. | [run-read.test.ts](../../packages/testing/test/kernel/run-read.test.ts): "runs the dependency query in the same unit, gated as the caller" |

<!-- src: packages/core/src/interpreter/answer-ask.ts:28-33, packages/core/src/interpreter/answer-ask.ts:34-45, packages/core/src/interpreter/answer-ask.ts:46-59, packages/core/src/interpreter/answer-ask.ts:60-82, packages/core/src/interpreter/refuse-request.ts:8-15, packages/testing/test/kernel/run-read.test.ts:238, packages/testing/test/kernel/run-read.test.ts:246, packages/testing/test/kernel/run-read.test.ts:256, packages/testing/test/kernel/run-read.test.ts:267, packages/testing/test/kernel/run-read-scopes.test.ts:235 -->

## Steps

- **S1** The id is looked up in the app's registry.
- **S2** Only a query that is not a generated action can be asked. The kernel runs generated actions itself.
- **S3** The asker is the module whose context built the request; without one recorded, the module of the running part.
- **S4** The rules are judged for the current principal, scope and flags, under the transport of the call.
- **S5** A query of the unit's own scope, or of scope `invocation`, runs in the same unit. A `backend` query asked from a tenant unit runs in a read-only snapshot of the backend.
- **S6** The handler runs with the context of the query's own module, in form `read`. Requests it yields are answered by the same answerers.

<!-- src: packages/core/src/interpreter/answer-ask.ts:28-82, packages/core/src/interpreter/authority-of.ts:5-11 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/interpreter/answer-ask.ts:21-83 -->

## Where to go next

- [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md): how every request reaches its answerer.
- [Check load visibility and authority](check-load-visibility-and-authority.md): which modules a handler may load from.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
