# Run a reaction chain

<!-- page: template=flow-page/1 head=a1eff492 -->

After a decision's events are written, each inline reaction decides on the events it matches, in module order, and its own events start the next level.

<!-- src: packages/core/src/reactions/dispatch-inline-reactions.ts:40-151, packages/core/src/effects/run-kernel-effects.ts:15-42 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Write rows, events and reactions](write-rows-events-and-reactions.md), [Run an invoke effect](run-an-invoke-effect.md).

An inline reaction is code that runs in the same unit as the event it reacts to. It writes events and asks for effects as a decision does, under the service principal of its module.

## Diagram

```mermaid
flowchart TD
  START(["A decision's events are written"])
  S1{"Inline reactions declared?"}
  S2{"A matching reaction and event remain?"}
  S3{"Level over 8?"}
  S4["Run the reaction as its module's service principal"]
  S5{"The reaction decided without error?"}
  S6["Write its events, rows and records"]
  S7{"Written items pass the rules and quotas?"}
  S8["Run the reactions of the events it wrote"]
  E1(["E1: continues"])
  E2(["E2: core.reaction_depth 500"])
  E3(["E3: passed through"])
  E4(["E4: passed through"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E5
  S2 -->|"yes"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 --> S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 --> S7
  S7 -->|"no"| E4
  S7 -->|"yes"| S8
  S8 --> S2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3,E4,E5 neutral
  class E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The app declares no inline reaction. | No answer is sent here. No reaction work is returned and the decision's own effects run next. | none |
| E2 | `core.reaction_depth` | A matching reaction would run at level 9 or deeper. | 500: "The reaction "<id>" nests deeper than 8 levels." with `limit` 8 in the details. | [inline-reactions.test.ts](../../packages/testing/test/kernel/inline-reactions.test.ts): "a chain of %i reactions %s" |
| E3 | `passed through` | The reaction throws or its decision fails. | The error, unchanged. The unit rolls back, so nothing of the command stays. | [inline-reactions.test.ts](../../packages/testing/test/kernel/inline-reactions.test.ts): "a failing reaction rolls the command back" |
| E4 | `passed through` | A written item of the reaction breaks a rule or a quota. | The error of the check, unchanged. The unit rolls back. | none |
| E5 | `continues` | Every matching reaction ran at every level. | No answer is sent here. The effects of the decision run, then those of each reaction in the order the reactions ran. | [inline-reactions.test.ts](../../packages/testing/test/kernel/inline-reactions.test.ts): "events come first, reactions second: rA(e1), rB(e1), rA(e2), rB(e2)"; "reactions run in module order, then by id" |

<!-- src: packages/core/src/reactions/dispatch-inline-reactions.ts:45-61, packages/core/src/reactions/dispatch-inline-reactions.ts:62-149, packages/core/src/reactions/reaction-depth-error.ts:5-12, packages/core/src/effects/run-kernel-effects.ts:36-41, packages/testing/test/kernel/inline-reactions.test.ts:112, packages/testing/test/kernel/inline-reactions.test.ts:169, packages/testing/test/kernel/inline-reactions.test.ts:228 -->

## Steps

- **S1** Inline reactions are those declared with inline timing. Without one, nothing else runs here.
- **S2** The reactions run in module order, then by id. The loop goes event by event: every reaction sees event 1, then every reaction sees event 2. A reaction runs only for the event types it names.
- **S3** The chain starts at level 1 and each nested level adds one. A reaction at level 9 is refused, so a chain of 8 passes and a chain of 9 fails.
- **S4** The reaction decides on the event as the unit wrote it, with the row as it stood right after that event. It acts as `<module>.system`. Its run carries no quota mark of the command.
- **S5** A throw in the reaction, or a refused read or effect in its decision, fails the unit.
- **S6** The reaction's drafts become events of the service principal, caused by the matched event. Its decision record keeps the planned effect ids. The write charges storage and appends the stream records it asks for.
- **S7** The rules and the item checks of the command judge what the reaction wrote.
- **S8** The events a reaction wrote are the input of the next level. An asynchronous process reaction folds its state when its job opens, on [Refresh the process state cache](refresh-the-process-state-cache.md).

<!-- src: packages/core/src/reactions/dispatch-inline-reactions.ts:45-149, packages/core/src/reactions/reactions-in-module-order.ts:5-15, packages/core/src/reactions/module-service-principal.ts:7-24, packages/core/src/reactions/open-async-reaction.ts:136-139, packages/core/src/reactions/dispatch-inline-reactions.test.ts:30, packages/testing/test/kernel/inline-reactions.test.ts:253 -->

## Settings and limits

- At most `8` levels of inline reactions and invoked commands in one chain; the next level is refused.

<!-- src: packages/core/src/reactions/max-reaction-depth.ts:2, packages/core/src/reactions/dispatch-inline-reactions.ts:61 -->

## Where to go next

- [Refresh the process state cache](refresh-the-process-state-cache.md): how a process folds and caches its state.
- [Run an invoke effect](run-an-invoke-effect.md): the effects a reaction requests.
- [Write rows, events and reactions](write-rows-events-and-reactions.md): where the chain starts.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
