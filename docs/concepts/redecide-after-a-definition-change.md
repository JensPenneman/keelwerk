# Redecide after a definition change

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller asks keelwerk to decide a recorded command again with the current build, and gets back whether the result is reproduced; nothing is stored.

<!-- src: packages/core/src/replay/redecide.ts:305-324 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [explain in the command line](../../packages/cli/src/commands/explain/explain.ts).

## Diagram

```mermaid
flowchart TD
  START(["A caller redecides a command id"])
  S1["Open a read-only unit"]
  S2{"Events recorded for the id?"}
  S3{"A decision record on the first event?"}
  S4{"Action is a command of the app?"}
  S5{"Input given or kept?"}
  S6{"Input is the recorded one?"}
  S7["Run decide on the recorded reads"]
  S8{"Run ends without an error?"}
  S9["Compare with the stored result"]
  S10{"Any difference?"}
  E1(["E1: core.not_found 404"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.validation 422"])
  E5(["E5: core.validation 422"])
  E6(["E6: ok 200"])
  E7(["E7: ok 200"])
  E8(["E8: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> S8
  S8 -->|"no"| E6
  S8 -->|"yes"| S9
  S9 --> S10
  S10 -->|"yes"| E7
  S10 -->|"no"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6,E7,E8 ok
  class E1,E2,E3,E4,E5 err
```

## Endings

An error is thrown before the run starts. Once the run starts, every keelwerk error is a returned result with `reproduced`, `differences`, and the recorded and redecided sides; any other error is thrown.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.not_found` | No event was recorded for the command id. | 404: "No events were recorded for command <id>." | [redecide.test.ts](../../packages/testing/test/kernel/redecide.test.ts): "a command id nothing was recorded for is not found" |
| E2 | `core.validation` | Events exist, but none carries a decision record, as when a command wrote only inline effect records. | 422: "Command <id> wrote no events with a decision record". | [redecide-prepare.test.ts](../../packages/testing/test/kernel/redecide-prepare.test.ts): "a decision that wrote only inline effect records (hooks.testEndpoint) answers validation: no decision record" |
| E3 | `core.not_found` | The recorded action is missing from the app or is not a command. | 404: "<action>" is not a command of this app. | none |
| E4 | `core.validation` | The decision kept no input and the caller passes none. | 422: "The decision did not keep its input: pass it (--input)." | none |
| E5 | `core.validation` | The given input is not the one the decision recorded. | 422: "The input is not the one the decision recorded", with the API version used. | [redecide.test.ts](../../packages/testing/test/kernel/redecide.test.ts): "another input than the recorded one is refused" |
| E6 | `ok` | The run fails with a keelwerk error: the handler now fails, or a replay limit stops it. | 200 with `reproduced` false and one line in `differences`; `refused` holds `core.replay_outside_horizon` or `core.replay_key_destroyed` for a limit. | [redecide.test.ts](../../packages/testing/test/kernel/redecide.test.ts): "a handler that now fails is a difference with the error code"; [redecide-request.test.ts](../../packages/testing/test/kernel/redecide-request.test.ts): "a re-decide outside the feed horizon still refuses with core.replay_outside_horizon" |
| E7 | `ok` | The run ends and events, effects, decision record or flags differ from the stored ones. | 200 with `reproduced` false and one line per difference, both sides shown. | [redecide.test.ts](../../packages/testing/test/kernel/redecide.test.ts): "a changed build is reported as differences, not committed" |
| E8 | `ok` | Everything matches the stored result. | 200 with `reproduced` true and no difference, both sides shown. | [redecide-prepare.test.ts](../../packages/testing/test/kernel/redecide-prepare.test.ts): "the same effect with the same input still reproduces" |

<!-- src: packages/core/src/replay/redecide.ts:60-71, packages/core/src/replay/redecide.ts:72-75, packages/core/src/replay/recorded-input-of.ts:11-28, packages/core/src/replay/check-recorded-input.ts:19-43, packages/core/src/replay/redecide.ts:146-158, packages/core/src/replay/redecide.ts:259-302, packages/core/src/replay/replay-failure.ts:3-30, packages/core/src/replay/redecide-result.ts:5-28, packages/testing/test/kernel/redecide.test.ts:130, packages/testing/test/kernel/redecide.test.ts:150, packages/testing/test/kernel/redecide.test.ts:170, packages/testing/test/kernel/redecide.test.ts:177, packages/testing/test/kernel/redecide-prepare.test.ts:138, packages/testing/test/kernel/redecide-prepare.test.ts:224, packages/testing/test/kernel/redecide-request.test.ts:218 -->

## Steps

- **S1** The keys of the scope are derived first, without creating any, and the unit opens read-only, so the run cannot commit.
- **S2** All events of the command id are read, transient ones included.
- **S3** Only events that carry a decision record belong to the decision; the first of them gives the action, the actor, the time and the build.
- **S4** The recorded action must be a command in the registry of the current build.
- **S5** A given input wins; otherwise the record's sealed input is opened. A destroyed key throws `core.replay_key_destroyed`.
- **S6** The input is compared with the decision base the record holds, or with the older fingerprint form.
- **S7** `decide` runs with the recorded time, flags, request and answers; every load is answered as of the recorded positions. A recorded prepare runs first.
- **S8** A keelwerk error in the run becomes a difference: "the handler now fails with <code>", or "cannot re-decide" for a replay limit.
- **S9** Events, requested effects, decision record and flags are compared with the stored ones; personal values are opened first, or compared by presence.
- **S10** The result is `reproduced` only when no difference is found.

<!-- src: packages/core/src/replay/redecide.ts:313-324, packages/core/src/replay/redecide.ts:60-129, packages/core/src/replay/recorded-input-of.ts:11-28, packages/core/src/replay/check-recorded-input.ts:28-43, packages/core/src/replay/replay-failure.ts:17-30, packages/core/src/replay/redecide.ts:131-297 -->

## Settings and limits

- `feedHorizon`: an input option, default `P7D`; a decision older than the horizon cannot answer its state reads, so the result sets `refused` to `core.replay_outside_horizon`.

<!-- src: packages/core/src/core-module/default-feed-horizon.ts:2, packages/core/src/replay/redecide.ts:91-96, packages/core/src/errors/core-error-codes.ts:139-142 -->

## Where to go next

- [Compose modules into an app](compose-modules-into-an-app.md): the registry whose actions are redecided.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
