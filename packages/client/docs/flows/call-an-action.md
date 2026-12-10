# Call an action

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller calls an action of the app with `invoke` or `attempt`; the answer is its value, and a command asked to wait is waited for.

<!-- src: packages/client/src/create-remote-client.ts:33-75, packages/client/src/run-invocation.ts:138-152 -->

Reached from: [Client flows](README.md), [@keelwerk/client](../../README.md).

Every call goes to the server first and passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). The endings of those steps reach the caller as error codes, which the pages of this flow list.

## Diagram

```mermaid
flowchart TD
  START(["A caller calls invoke or attempt"])
  S1[["Send a call and read its answer"]]
  S2{"Waiting for effects asked?"}
  S3[["Wait for the effects of a command"]]
  E1(["E1: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| S3
  S2 -->|"no"| E1
  S3 --> E1
  click S1 href "send-a-call-and-read-its-answer.md"
  click S3 href "wait-for-the-effects-of-a-command.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class S1,S3 link
```

Links in the diagram: [Send a call and read its answer](send-a-call-and-read-its-answer.md), [Wait for the effects of a command](wait-for-the-effects-of-a-command.md).

## Endings

| End | Result | When                                                                     | The caller receives                                                                                      | Proved by                                                                                                                                                                                                                                                                                         |
| --- | ------ | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`   | The answer was read and, when asked, the effects of the command settled. | 200 with the value of the action; an async command gives its receipt, which the server answers with 202. | [remote-client.test.ts](../../test/remote-client.test.ts): "exposes the command id and the effects on a command result, and neither on a query"; [remote-client.test.ts](../../test/remote-client.test.ts): "answers a receipt for an async command and for an either command that prefers async" |

<!-- src: packages/client/src/run-invocation.ts:91-134, packages/client/src/create-remote-client.ts:37-40, packages/client/src/create-remote-client.ts:69-74 -->

## Steps

- **S1** The call is sent and its answer read; the endings of that step are on its page. `invoke` rejects with the error; `attempt` returns it as `{ ok: false, error }`.
- **S2** The wait runs only when `waitEffects` is `true` or `{ timeoutMs }` and the command returned effects; an accepted asynchronous answer lists none, so it resolves at once.
- **S3** The wait runs on the effects of the command; a failure of it ends the call with the endings of its page.

<!-- src: packages/client/src/run-invocation.ts:59-134, packages/client/src/create-remote-client.ts:33-75, packages/client/src/invoke-options.ts:8-19 -->

## Settings and limits

- `waitEffects.timeoutMs`: call option, milliseconds; when reached before every effect settled, the call fails with `client.effects_unsettled`.

<!-- src: packages/client/src/run-invocation.ts:107-120, packages/client/test/live/invoke-wait-unsettled.test.ts:37 -->

## Where to go next

- [Send a call and read its answer](send-a-call-and-read-its-answer.md): every call is sent and its answer read.
- [Wait for the effects of a command](wait-for-the-effects-of-a-command.md): a call that asks to wait for its effects.
- [Client flows](README.md): every flow of this package.
- [@keelwerk/client](../../README.md): what the package adds and how to use it.
