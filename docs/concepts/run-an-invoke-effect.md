# Run an invoke effect

<!-- page: template=flow-page/1 head=a1eff492 -->

A decision or an inline reaction asks for a command by value; keelwerk queues it with the unit or runs it inside the unit.

<!-- src: packages/core/src/effects/run-invoke-effect.ts:20-34, packages/core/src/effects/run-invoke-effect.ts:63-134 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Write rows, events and reactions](write-rows-events-and-reactions.md), [Run a reaction chain](run-a-reaction-chain.md), [Perform the effects of a decision](perform-the-effects-of-a-decision.md).

An invoke effect is a request in a decision for another command to run. The command never returns its result to the decision; only the ids of the effects it requested come back.

## Diagram

```mermaid
flowchart TD
  START(["A decision invokes a command"])
  S1[["Check an invoke effect"]]
  S2[["Authorize an invoke effect"]]
  S3{"Error map fits a command run here?"}
  S4{"Queued with the unit?"}
  S5["Queue the command job"]
  S6{"Command declares prepare?"}
  S7{"Chain depth under 8?"}
  S8[["Run an invoked command in the unit"]]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: continues"])
  E3(["E3: core.request_not_allowed 500"])
  E4(["E4: core.reaction_depth 500"])
  E5(["E5: continues"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S5 --> E2
  S4 -->|"no"| S6
  S6 -->|"yes"| E3
  S6 -->|"no"| S7
  S7 -->|"no"| E4
  S7 -->|"yes"| S8
  S8 --> E5
  click S1 href "check-an-invoke-effect.md"
  click S2 href "authorize-an-invoke-effect.md"
  click S8 href "run-an-invoked-command-in-the-unit.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E5 neutral
  class E1,E3,E4 err
  class S1,S2,S8 link
```

Links in the diagram: [Check an invoke effect](check-an-invoke-effect.md), [Authorize an invoke effect](authorize-an-invoke-effect.md), [Run an invoked command in the unit](run-an-invoked-command-in-the-unit.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The effect has an error map and the command is queued, or the map names an error the command or the caller does not declare. | 500 with the reason in the message. The decision fails. | [check-invoke-errors.test.ts](../../packages/core/src/effects/check-invoke-errors.test.ts): "a map on a deferred invoke is refused" |
| E2 | `continues` | The command is queued: it is async, or either with `prefer: 'async'`, or a backend command from a tenant unit. | No answer is sent here; the effect gives no ids back. The job commits with the unit. | [kernel-effects.test.ts](../../packages/testing/test/kernel/kernel-effects.test.ts): "an async command is enqueued with the unit" |
| E3 | `core.request_not_allowed` | The command declares `prepare`, which runs outside a unit. | 500: the command declares prepare, which runs outside a unit before the command begins. | [kernel-effects.test.ts](../../packages/testing/test/kernel/kernel-effects.test.ts): "a command of a level this unit cannot reach, an unknown command and a prepare command are refused" |
| E4 | `core.reaction_depth` | The decision already sits 8 levels deep in a chain of reactions and invoked commands. | 500: "The command "<action>" nests deeper than 8 levels." with `limit` 8 in the details. | `packages/core/src/effects/run-invoke-effect.ts:105` |
| E5 | `continues` | The command is neither queued nor refused. | No answer is sent here; the effect goes on to [Run an invoked command in the unit](run-an-invoked-command-in-the-unit.md). | `packages/core/src/effects/run-invoke-effect.ts:106-134` |

<!-- src: packages/core/src/effects/check-invoke-errors.ts:13-41, packages/core/src/effects/run-invoke-effect.ts:63-98, packages/core/src/effects/run-invoke-effect.ts:99-105, packages/core/src/reactions/reaction-depth-error.ts:5-12, packages/core/src/reactions/max-reaction-depth.ts:2, packages/core/src/effects/check-invoke-errors.test.ts:34, packages/testing/test/kernel/kernel-effects.test.ts:89, packages/testing/test/kernel/kernel-effects.test.ts:136, packages/core/src/effects/run-invoke-effect.ts:106-134 -->

## Steps

- **S1** The name, the level and the input of the effect are checked.
- **S2** The command meets the gates and rules as an outside call does, under the principal the decision acts as.
- **S3** An error map names the failures of the command that become declared errors of the caller. It needs the command to run in this decision; a key the command does not declare is refused.
- **S4** A command is queued when its level makes it a backend command, when it is async, or when it is either and the effect asks `prefer: 'async'`.
- **S5** The job carries the sealed input, the command id derived from the effect id, and a group for a backend command from a tenant. The effect gives no ids back.
- **S6** `prepare` runs outside a unit before a command begins, so a command that declares it is not run inside a decision.
- **S7** The depth of the decision is compared with the limit of 8 levels, the same limit that bounds a chain of inline reactions.
- **S8** The command runs in a savepoint of the unit, under the command id derived from the effect id. A repeated decision runs it under the same id.

<!-- src: packages/core/src/effects/run-invoke-effect.ts:40-67, packages/core/src/effects/run-invoke-effect.ts:68-98, packages/core/src/effects/run-invoke-effect.ts:99-105, packages/core/src/effects/check-invoke-errors.ts:5-12 -->

## Settings and limits

- At most `8` levels of inline reactions and invoked commands in one chain; the next level is refused.

<!-- src: packages/core/src/reactions/max-reaction-depth.ts:2, packages/core/src/effects/run-invoke-effect.ts:105 -->

## Where to go next

- [Run an invoked command in the unit](run-an-invoked-command-in-the-unit.md): the savepoint and what a failure becomes.
- [Run a reaction chain](run-a-reaction-chain.md): the chain depth that an invoke shares.
- [Write rows, events and reactions](write-rows-events-and-reactions.md): where effects run after a decision.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
