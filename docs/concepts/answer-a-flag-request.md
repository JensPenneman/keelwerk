# Answer a flag request

<!-- page: template=flow-page/1 head=a1eff492 -->

A handler reads a flag of the app; the interpreter answers from the invocation's snapshot, or with the declared default, and records the read.

<!-- src: packages/core/src/interpreter/answer-flag.ts:16-33, packages/core/src/interpreter/create-request-answerer.ts:60 -->

Reached from: [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md), [Life of an action call](life-of-an-action-call.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

A flag request is made by `ctx.flags.<module>.<flag>`, which wants the value, and by `ctx.flagDetails(key)`, which wants the full resolution. Its key is `<module id>.<flag>`.

## Diagram

```mermaid
flowchart TD
  START(["A handler yields a flag request"])
  S1[["Answer a draft with the interpreter"]]
  S2{"Key is a declared flag?"}
  S3{"Invocation has a flag snapshot?"}
  S4["Read the flag from the snapshot"]
  S5["Take the declared default"]
  S6["Record the read for the event"]
  S7{"Details asked for?"}
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> S6
  S5 --> S6
  S6 --> S7
  S7 -->|"no"| E2
  S7 -->|"yes"| E3
  click S1 href "answer-a-draft-with-the-interpreter.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3 neutral
  class E1 err
  class S1 link
```

Links in the diagram: [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The key names no flag that a module of the app declares. | 500: `"<key>" is not a flag of this app`, in the message `flag is not allowed here: ...`. | `packages/core/src/interpreter/answer-flag.ts:21` |
| E2 | `continues` | The key is a flag and the handler asked for the value. | No answer is sent here; the handler gets the boolean, string or number. | [flags.test.ts](../../packages/testing/test/kernel/flags.test.ts): "with KEELWERK_FLAG_LIBRARY_NEW_FLOW=true library.addFeaturedBook runs and its event's meta.flags records the read" |
| E3 | `continues` | The key is a flag and the handler asked for the details. | No answer is sent here; the handler gets the resolution: `value`, `variant`, `reason`, `provider` and, when set, `ruleVersion` and `errorCode`. | [flags.test.ts](../../packages/testing/test/kernel/flags.test.ts): "a throwing provider serves the default with ERROR and the call succeeds" |

<!-- src: packages/core/src/interpreter/answer-flag.ts:20-23, packages/core/src/interpreter/refuse-request.ts:8-15, packages/core/src/interpreter/answer-flag.ts:24-32, packages/core/src/contexts/flag-resolution.ts:1-20, packages/testing/test/kernel/flags.test.ts:10, packages/testing/test/kernel/flags.test.ts:70, packages/core/src/interpreter/answer-flag.ts:32 -->

## Steps

- **S1** The request reaches the answerer of its kind from the draft loop.
- **S2** The key is looked up among the flags the registry holds. A caller's text never adds a flag to them.
- **S3** The snapshot is the set of flags the invocation sees. Without one, every flag answers its declared default.
- **S4** The snapshot gives one resolution per flag for the whole invocation.
- **S5** The default is the one the flag declares, with the reason `DEFAULT`, the provider `default` and, for a value that is not an object, its text as the variant.
- **S6** The read is stored with its key, variant, reason and rule version (`null` when none), and becomes part of the event's flag list.
- **S7** `ctx.flags` answers the value alone. `ctx.flagDetails` answers the whole resolution.

<!-- src: packages/core/src/interpreter/dispatch-request.ts:21-24, packages/core/src/flags/flag-spec-of.ts:10-11, packages/core/src/kernel/answer-context.ts:34-35, packages/core/src/flags/flag-snapshot.ts:4-9, packages/core/src/flags/default-flag-resolution.ts:12-17, packages/core/src/interpreter/answer-flag.ts:26-31, packages/core/src/write-path/open-decision.ts:133-135, packages/core/src/interpreter/run-read-unit.ts:106-108, packages/core/src/protocol/flag-request.ts:4-10 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/interpreter/answer-flag.ts:16-33 -->

## Where to go next

- [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md): how the request reaches this answerer.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
