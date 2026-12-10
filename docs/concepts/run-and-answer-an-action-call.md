# Run and answer an action call

<!-- page: template=flow-page/1 head=a1eff492 -->

The invoker runs an admitted action under its deadline: a command goes to the command runner, a query is read for its answer.

<!-- src: packages/core/src/invoker/stages/execute.ts:55-177, packages/core/src/invoker/stages/with-deadline.ts:21-56 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Check input and rights of a call](check-input-and-rights-of-a-call.md).

This part follows [Check input and rights of a call](check-input-and-rights-of-a-call.md). The answer is shaped on [Shape and send the answer](shape-and-send-the-answer.md).

## Diagram

```mermaid
flowchart TD
  START(["An admitted call reaches execute"])
  S1{"Action is a command?"}
  S2{"A write path is wired?"}
  S3[["Start a command"]]
  S4{"Timeout passed and the run rolled back?"}
  S5{"Action is a query?"}
  S6{"Client signal already aborted?"}
  S7["Run the read under its timeout"]
  S8{"Timeout passed before the read ended?"}
  S9{"Client left during the read?"}
  S10[["Shape and send the answer"]]
  E1(["E1: core.not_implemented 501"])
  E2(["E2: core.timeout 503"])
  E3(["E3: core.live_unavailable 503"])
  E4(["E4: core.unavailable 503"])
  E5(["E5: core.timeout 503"])
  E6(["E6: core.unavailable 503"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S5
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S10
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"yes"| E4
  S6 -->|"no"| S7
  S7 --> S8
  S8 -->|"yes"| E5
  S8 -->|"no"| S9
  S9 -->|"yes"| E6
  S9 -->|"no"| S10
  S10 --> E7
  click S3 href "start-a-command.md"
  click S10 href "shape-and-send-the-answer.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E1,E2,E3,E4,E5,E6 err
  class S3,S10 link
```

Links in the diagram: [Start a command](start-a-command.md), [Shape and send the answer](shape-and-send-the-answer.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.not_implemented` | The action is a command and no write path is wired. | 501 with code `core.not_implemented`. The command does not run. | [invoker.test.ts](../../packages/testing/test/kernel/invoker.test.ts): "execute: a command without a write path is not_implemented" |
| E2 | `core.timeout` | The command's whole run, receipt and write included, ends after `timeoutMs` passes, and it rolled back. | 503 with code `core.timeout`: "The action exceeded its timeout." | [invoker-limits.test.ts](../../packages/testing/test/kernel/invoker-limits.test.ts): "a command past its timeout that rolls back on the abort is unavailable with core.timeout" |
| E3 | `core.live_unavailable` | The action is neither a query nor a command, such as a subscription. | 503 with code `core.live_unavailable`. | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "without a hub subscribe answers core.live_unavailable at execute, and a refused caller gets forbidden at authorize first" |
| E4 | `core.unavailable` | The client's signal is already aborted when a query starts. | 503 with code `core.unavailable`: "The request was cancelled." | none |
| E5 | `core.timeout` | The read of a query is not finished when `timeoutMs` passes. | 503 with code `core.timeout` and the same message as E2. | [invoker-limits.test.ts](../../packages/testing/test/kernel/invoker-limits.test.ts): "a query past its timeout is unavailable with core.timeout" |
| E6 | `core.unavailable` | The client leaves while a query is read. | 503 with code `core.unavailable` and the same message as E4. | none |
| E7 | `continues` | The command ends before `timeoutMs` passes, or commits before it sees the abort, or the read ends in time and the client stays. | No answer is sent here; the output goes on to [Shape and send the answer](shape-and-send-the-answer.md). | none |

<!-- src: packages/core/src/invoker/stages/execute.ts:55-63, packages/core/src/invoker/stages/execute.ts:68-98, packages/core/src/invoker/stages/execute.ts:101-177, packages/core/src/invoker/stages/with-deadline.ts:21-26, packages/core/src/invoker/stages/with-deadline.ts:29-37, packages/core/src/invoker/stages/with-deadline.ts:43-57, packages/testing/test/kernel/invoker.test.ts:269, packages/core/src/invoker/route-subscribe.test.ts:51, packages/testing/test/kernel/invoker-limits.test.ts:46, packages/testing/test/kernel/invoker-limits.test.ts:143 -->

## Steps

- **S1** A command takes the command path. Any other action is checked for a query next.
- **S2** The write path is `env.options.commands`, which the runtime sets through `controlCommandsOf`. Without one, the command is refused.
- **S3** The command runner runs inside the deadline of the action's `timeoutMs`, and its receipt and write run inside it. The run gets no client signal.
- **S4** The timeout is judged only after the run returns: it counts when the run rolled back after the timer aborted it. A command that committed first answers its result.
- **S5** A query takes the query path. Any other kind is refused as live.
- **S6** The query's client signal is checked first. An aborted signal refuses the query at once.
- **S7** The read runs under the action's `timeoutMs`, with the client signal. It is `runRead`, or `runGeneratedRead` for a [generated action](read-rows-with-a-generated-action.md).
- **S8** A query past its timeout is rejected when the timer fires, without waiting for the read to end.
- **S9** A client that leaves during the read ends it with `core.unavailable`.
- **S10** The result of a command or query carries its output and `scope`. It goes on to the answer.

<!-- src: packages/core/src/invoker/stages/execute.ts:55-98, packages/core/src/invoker/stages/execute.ts:99, packages/core/src/invoker/stages/execute.ts:101-177, packages/core/src/runtime/invoker-options-of.ts:77, packages/core/src/runtime/control-commands-of.ts:14-23, packages/core/src/invoker/stages/with-deadline.ts:6-9, packages/core/src/invoker/stages/with-deadline.ts:21-57 -->

## Settings and limits

- `timeoutMs`: the action's own deadline, when it sets one; its command run or query read is bounded by it.
- A command gets no client signal, so a client that leaves does not stop its run.

<!-- src: packages/core/src/invoker/stages/execute.ts:68-98, packages/core/src/invoker/stages/with-deadline.ts:6-9 -->

## Where to go next

- [Start a command](start-a-command.md): the command's run and its receipt.
- [Shape and send the answer](shape-and-send-the-answer.md): the answer of a query or a command.
- [Read rows with a generated action](read-rows-with-a-generated-action.md): the read of a generated action.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
