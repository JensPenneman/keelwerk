# Wait for effects by id

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller names effect ids and gets their statuses once they settle, or as they stand when the timeout ends the wait.

<!-- src: packages/client/src/wait-for-effects.ts:11-16, packages/client/src/settle-remote-effects.ts:16-39 -->

Reached from: [Client flows](README.md), [@keelwerk/client](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller calls waitForEffects with effect ids"])
  S1{"Ids given?"}
  S2{"Caller aborted?"}
  S3{"A watch failed?"}
  S4{"Some ids missing at the first head?"}
  S5{"Every status settled before the timeout?"}
  E1(["E1: ok"])
  E2(["E2: passed through"])
  E3(["E3: passed through"])
  E4(["E4: core.not_found 404"])
  E5(["E5: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 -->|"yes"| E1
  S5 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  class START neutral
  class E1,E5 ok
  class E2,E3 neutral
  class E4 err
```

## Endings

| End | Result           | When                                                                                        | The caller receives                                                                    | Proved by                                                                                                                                                                                                                                                                                                                       |
| --- | ---------------- | ------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`             | Every found status settled, or no ids were given.                                           | The statuses in the order of the ids.                                                  | [wait-for-effects.test.ts](../../test/live/wait-for-effects.test.ts): "answers the settled status of the effect a command requested"; [wait-for-effects.test.ts](../../test/live/wait-for-effects.test.ts): "sends nothing for no ids"                                                                                          |
| E2  | `passed through` | The caller aborts the wait.                                                                 | The abort reason, thrown as it is, after every watch closed.                           | [settle-effects.test.ts](../../test/live/settle-effects.test.ts): "rejects with the abort reason and with a watch that fails, closing the watches first"                                                                                                                                                                        |
| E3  | `passed through` | A watch fails, for example with `core.live_unavailable` when the server has no live module. | The watch's error, thrown as it is, after every watch closed.                          | [settle-effects.test.ts](../../test/live/settle-effects.test.ts): "rejects with the abort reason and with a watch that fails, closing the watches first"; [remote-client-no-live.test.ts](../../test/live/remote-client-no-live.test.ts): "a 404 subscribe endpoint is core.live_unavailable, for subscribe and waitForEffects" |
| E4  | `core.not_found` | Some ids have no status from any watch at the first head.                                   | 404: "<n> of the effects are not known to this caller.", with the count as the number. | [wait-for-effects.test.ts](../../test/live/wait-for-effects.test.ts): "rejects an id the caller never requested with core.not_found"                                                                                                                                                                                            |
| E5  | `ok`             | The timeout, or the end of a watch, came before every status settled.                       | The statuses as they stand; the ones still requested say so.                           | [invoke-wait-unsettled.test.ts](../../test/live/invoke-wait-unsettled.test.ts): "waitForEffects passes timeoutMs on: it resolves at the timeout with the statuses it has"                                                                                                                                                       |

<!-- src: packages/client/src/settle-effects.ts:23-121, packages/client/src/settle-remote-effects.ts:32-38, packages/client/src/wait-for-effects.ts:11-16 -->

## Steps

- **S1** With no ids the call resolves at once with no statuses and sends nothing.
- **S2** An abort is thrown after every watch closed; a signal that is already aborted rejects at once with its reason.
- **S3** A watch error closes every watch and is thrown.
- **S4** At a watch's first head, the ids it has no status for are missing; the wait ends with them, and the call then fails.
- **S5** The wait ends when every found status is settled or at `timeoutMs`. Duplicate ids are removed; statuses come back in the order of the ids, and an id with no status yet is left out.

<!-- src: packages/client/src/settle-effects.ts:28-30, packages/client/src/settle-effects.ts:44-88, packages/client/src/settle-effects.ts:115-116, packages/client/src/settle-remote-effects.ts:32-37 -->

## Settings and limits

- At most `100` effect ids per watch; more ids open more watches, in parallel.
- `timeoutMs`: option in milliseconds; when reached, the wait ends with the statuses as they stand.

<!-- src: packages/client/src/settle-effects.ts:4-5, packages/client/src/settle-effects.ts:83-88, packages/client/src/wait-for-effects.ts:14 -->

## Where to go next

- [Wait for the effects of a command](wait-for-the-effects-of-a-command.md): the wait a call makes on its own command.
- [Subscribe to a stream](subscribe-to-a-stream.md): the wait watches the effects through a subscription.
- [Client flows](README.md): every flow of this package.
- [@keelwerk/client](../../README.md): what the package adds and how to use it.
