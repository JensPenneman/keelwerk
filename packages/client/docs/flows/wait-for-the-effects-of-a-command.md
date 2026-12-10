# Wait for the effects of a command

<!-- page: template=flow-page/1 head=a1eff492 -->

A call that asks to wait for its command's effects watches them until they settle, and a failure of the wait is reported with the command id and marked as not retryable.

<!-- src: packages/client/src/run-invocation.ts:103-134, packages/client/src/run-invocation.ts:36-51 -->

Reached from: [Call an action](call-an-action.md), [Client flows](README.md), [@keelwerk/client](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A call asks to wait for its command's effects"])
  S1{"Command returned effects?"}
  S2{"Every effect settled with no failure?"}
  S3{"Caller aborted?"}
  S4{"Wait ended before every effect settled?"}
  S5{"Failure is a client error?"}
  E1(["E1: ok 200"])
  E2(["E2: passed through"])
  E3(["E3: client.effects_unsettled 503"])
  E4(["E4: an error code"])
  E5(["E5: core.unavailable 503"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2 neutral
  class E3,E4,E5 err
```

## Endings

| End | Result                     | When                                                                                         | The caller receives                                                                                                                                               | Proved by                                                                                                                                                                         |
| --- | -------------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`                       | The command returned no effects, or every effect settled.                                    | 200 with the value of the call.                                                                                                                                   | [wait-for-effects.test.ts](../../test/live/wait-for-effects.test.ts): "invoke with waitEffects resolves once the effect settled"                                                  |
| E2  | `passed through`           | The caller aborts the call after the command committed.                                      | The abort, thrown as it is, not as a `ClientError`.                                                                                                               | [committed-wait-failures.test.ts](../../test/live/committed-wait-failures.test.ts): "the caller’s own abort is thrown as it is"                                                   |
| E3  | `client.effects_unsettled` | The wait ended before every effect settled: the timeout came first, or a watch closed early. | 503 as a `ClientError`, not retryable, with the command id and the effects in its details.                                                                        | [invoke-wait-unsettled.test.ts](../../test/live/invoke-wait-unsettled.test.ts): "a timeoutMs that is reached before the head is client.effects_unsettled with the command id"     |
| E4  | an error code              | The wait failed with a `ClientError`, such as an error of a watch.                           | The error's own code and kind, not retryable, with the command id and the effects in its details. A `core.timeout` of a watch becomes `client.effects_unsettled`. | [remote-client-no-live.test.ts](../../test/live/remote-client-no-live.test.ts): "a wait that fails after the command committed keeps its command id and is not retryable"         |
| E5  | `core.unavailable`         | The wait failed with an error that is no `ClientError`.                                      | 503 as a `ClientError`: "The wait for the effects failed."; not retryable, with the original error as its cause.                                                  | [committed-wait-failures.test.ts](../../test/live/committed-wait-failures.test.ts): "a failure that is no client error at all is core.unavailable with the original as its cause" |

<!-- src: packages/client/src/run-invocation.ts:107-134, packages/client/src/run-invocation.ts:36-51, packages/client/src/settle-remote-effects.ts:16-39 -->

## Steps

- **S1** A call whose answer lists no effects does not wait. `waitEffects` is `true` or `{ timeoutMs }`; each effect status is watched through `core.effectStatusWatch`.
- **S2** The watch settles every effect the command returned; the timeout, when given, ends the wait first.
- **S3** An abort of the caller is thrown as it is, also after the command committed.
- **S4** A wait that ended with effects still requested, or a watch that closed early, is `client.effects_unsettled`.
- **S5** Any other wait failure is marked not retryable and keeps the command id and the effects; the call is never sent again by the client.

<!-- src: packages/client/src/run-invocation.ts:107-132, packages/client/src/settle-effects.ts:44-88, packages/client/src/settle-effects.ts:115-116 -->

## Settings and limits

- `waitEffects.timeoutMs`: call option, milliseconds; when reached before every effect settled, the wait ends and the call fails with `client.effects_unsettled`.
- At most `100` effect ids per watch; more ids open more watches, in parallel.

<!-- src: packages/client/src/run-invocation.ts:110-113, packages/client/src/settle-effects.ts:4-5, packages/client/src/settle-effects.ts:31-33 -->

## Where to go next

- [Wait for effects by id](wait-for-effects-by-id.md): the call to use again after a failed wait, with the effect ids it names.
- [Subscribe to a stream](subscribe-to-a-stream.md): the wait watches the effects through a subscription.
- [Client flows](README.md): every flow of this package.
- [@keelwerk/client](../../README.md): what the package adds and how to use it.
