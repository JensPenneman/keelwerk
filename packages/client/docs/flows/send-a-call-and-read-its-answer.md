# Send a call and read its answer

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller's call is checked against the surface, sent once with its command id, retried on network failures, and its answer is read.

<!-- src: packages/client/src/run-invocation.ts:59-93, packages/client/src/send-with-retry.ts:26-56 -->

Reached from: [Call an action](call-an-action.md), [Client flows](README.md), [@keelwerk/client](../../README.md).

Every call goes to the server first and passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). The endings of those steps reach the caller as error codes, which the endings below list.

## Diagram

```mermaid
flowchart TD
  START(["A caller calls an action"])
  S1[["Load the surface"]]
  S2{"Waiting asked without a live module in the surface?"}
  S3{"Action is in the surface?"}
  S4{"Input fits the action's fields?"}
  S5["Send the call with its command id"]
  S6{"Answer reached after the retries?"}
  S7{"Answer is an ok envelope?"}
  S8{"Answer is a well formed error envelope?"}
  S9{"Receipt given, or value fits the output?"}
  E1(["E1: core.live_unavailable 503"])
  E2(["E2: core.not_found 404"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.unavailable 503"])
  E5(["E5: core.internal 500"])
  E6(["E6: an error code"])
  E7(["E7: core.internal 500"])
  E8(["E8: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 -->|"no"| S8
  S7 -->|"yes"| S9
  S8 -->|"no"| E5
  S8 -->|"yes"| E6
  S9 -->|"no"| E7
  S9 -->|"yes"| E8
  click S1 href "load-the-surface.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E8 neutral
  class E1,E2,E3,E4,E5,E6,E7 err
  class S1 link
```

Links in the diagram: [Load the surface](load-the-surface.md).

## Endings

| End | Result                  | When                                                                                    | The caller receives                                                                                                | Proved by                                                                                                                                                                                                                                                                                      |
| --- | ----------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.live_unavailable` | The call asks to wait for effects and the surface has no live module.                   | 503 as a `ClientError`; nothing is sent.                                                                           | [remote-client-no-live.test.ts](../../test/live/remote-client-no-live.test.ts): "waitEffects on a surface without the live module is refused before anything is sent"                                                                                                                          |
| E2  | `core.not_found`        | The surface has no action with the name given.                                          | 404: "The surface has no action" followed by the name.                                                             | [remote-client.test.ts](../../test/remote-client.test.ts): "refuses a surface of another API version and an action the surface lacks"                                                                                                                                                          |
| E3  | `core.validation`       | The input does not fit the fields of the action.                                        | 422; nothing is sent.                                                                                              | [remote-client.test.ts](../../test/remote-client.test.ts): "rejects an input that does not fit the surface before sending it"                                                                                                                                                                  |
| E4  | `core.unavailable`      | Every attempt failed: no answer, a broken body, or gateway answers without JSON.        | 503: "The server could not be reached."                                                                            | [retry.test.ts](../../test/retry.test.ts): "gives up after three retries with unavailable core.unavailable"; [protocol-edges.test.ts](../../test/protocol-edges.test.ts): "ends as core.unavailable, which attempt returns"                                                                    |
| E5  | `core.internal`         | The answer is no ok envelope and no error envelope with a known kind, code and message. | 500: "The server answered" the HTTP status "without an error envelope."                                            | [remote-client.test.ts](../../test/remote-client.test.ts): "an error envelope whose kind is no error kind is a core.internal failure"                                                                                                                                                          |
| E6  | an error code           | The answer is an error envelope.                                                        | The code, message and kind the server sent, with the status of its kind; declared details are decoded.             | [remote-client.test.ts](../../test/remote-client.test.ts): "rejects with a KeelwerkError and attempt returns the declared error with decoded details"; [remote-client.test.ts](../../test/remote-client.test.ts): "returns taxonomy errors from attempt, and does not retry an error envelope" |
| E7  | `core.internal`         | The value does not fit the output of the action and no receipt is given.                | 500: "The answer does not match the surface:" the output of the action, with the issues; the caller gets no value. | `packages/client/src/run-invocation.ts:100-102`, `packages/client/src/decode-with-surface.ts:13-19`                                                                                                                                                                                            |
| E8  | `continues`             | The answer was read; its value or receipt is handed on.                                 | No answer is sent; the value goes on to the wait, when asked, or returns.                                          | [remote-client.test.ts](../../test/remote-client.test.ts): "exposes the command id and the effects on a command result, and neither on a query"                                                                                                                                                |

<!-- src: packages/client/src/run-invocation.ts:59-102, packages/client/src/error-of-envelope.ts:10-47, packages/client/src/decode-with-surface.ts:12-20, packages/client/src/client-failure.ts:14-23 -->

## Steps

- **S1** The surface loads on the first call of a client and is kept. A failed load is not kept, so the next call tries again; that failure ends the call (see Load the surface).
- **S2** Waiting is refused before anything is sent when the surface has no live module.
- **S3** The ref must name an action of the surface.
- **S4** The input is encoded with the surface; a filter operand that is no id is refused before sending.
- **S5** A command gets a UUIDv7 command id unless the caller gives one; a query gets none. Every retry carries the same body.
- **S6** Network failures and gateway answers 502, 503 and 504 without JSON are retried, with backoff, up to `retry.retries` times. A caller's abort is thrown as it is, not as a `ClientError`, and is never retried.
- **S7** An answer that is no ok envelope is read as an error envelope.
- **S8** The error envelope carries a kind, code and message; declared details are decoded with the surface.
- **S9** A receipt is returned unchanged; a value is decoded with the output of the action.

<!-- src: packages/client/src/run-invocation.ts:59-78, packages/client/src/encode-action-input.ts:27-46, packages/client/src/new-command-id.ts:1-14, packages/client/src/send-with-retry.ts:26-56, packages/client/src/create-surface-cache.ts:12-32 -->

## Settings and limits

- `retry.retries`: setting, integer, default `3`; retries of a network failure or a gateway answer after the first attempt.
- `retry.baseDelayMs`: setting, integer, default `200`; the base of the backoff in milliseconds, a random delay up to this value doubled per retry, capped at `retry.maxDelayMs`, default `5000`.

<!-- src: packages/client/src/create-retry-policy.ts:22-30, packages/client/src/backoff-delay.ts:4-7 -->

## Where to go next

- [Load the surface](load-the-surface.md): when the surface is not loaded.
- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md): the steps the server runs for the call.
- [Client flows](README.md): every flow of this package.
- [@keelwerk/client](../../README.md): what the package adds and how to use it.
