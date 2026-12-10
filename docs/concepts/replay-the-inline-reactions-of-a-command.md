# Replay the inline reactions of a command

<!-- page: template=flow-page/1 head=a1eff492 -->

A re-decide replays the inline reactions a command triggered, each with its own recorded reads and answers, and returns the events written and the differences found.

<!-- src: packages/core/src/replay/replay-reactions.ts:84-91, packages/core/src/replay/replay-reactions.ts:214-218 -->

Reached from: [Replay events into rows](replay-events-into-rows.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A re-decide has re-decided the command"])
  S1["Group the recorded reaction events"]
  S2{"Another event and reaction to replay?"}
  S3{"Depth within 8 levels?"}
  S4["Re-decide the reaction as recorded"]
  S5{"Handler and drafts resolve?"}
  S6["Compare with the recorded decision"]
  S7["Replay the reactions to its events"]
  S8{"Every recorded decision re-decided?"}
  S9["Note the decisions left over"]
  E1(["E1: core.reaction_depth 500"])
  E2(["E2: passed through"])
  E3(["E3: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| S3
  S2 -->|"no more"| S8
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"no"| E2
  S5 -->|"yes"| S6
  S6 --> S7
  S7 --> S2
  S8 -->|"yes"| E3
  S8 -->|"no"| S9
  S9 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.reaction_depth` | Reactions to reactions nest deeper than 8 levels. | 500 with code `core.reaction_depth`: the reaction "nests deeper than 8 levels." | `packages/core/src/replay/replay-reactions.ts:120` |
| E2 | `passed through` | A reaction handler throws, or a replayed draft finds no row or a row at another version. | The error unchanged, such as `core.not_found`, `core.version_mismatch` or a replay mismatch. | `packages/core/src/replay/replay-reactions.ts:147-162` |
| E3 | `continues` | Every event is replayed. | No HTTP answer. The `events` the reactions write on replay and the `differences` against the record, none when they agree. | [passkey-link-accounts.test.ts](../../packages/module-auth/test/passkey-link-accounts.test.ts): "the finish for a drawn subject re-decides from its record" |

<!-- src: packages/core/src/replay/replay-reactions.ts:120, packages/core/src/reactions/reaction-depth-error.ts:4-12, packages/core/src/reactions/max-reaction-depth.ts:1-2, packages/core/src/replay/replay-reactions.ts:147-162, packages/core/src/replay/resolve-replayed-drafts.ts:36-85, packages/core/src/replay/replay-reactions.ts:214-218, packages/core/src/replay/replay-reactions.ts:120, packages/core/src/replay/replay-reactions.ts:147-162, packages/module-auth/test/passkey-link-accounts.test.ts:105 -->

## Steps

- **S1** Recorded events of the reactions are grouped by decision: consecutive events of one reaction caused by one event form a group.
- **S2** For each event the command wrote, the reactions that listen to it run in module order; an event no reaction matches is skipped.
- **S3** A chain deeper than `maxReactionDepth` stops the replay.
- **S4** The reaction runs under its module's service principal, with the flags, reads and answers of its recorded decision. Without a record it reads as of the end of the command.
- **S5** A reaction that writes no draft leaves no record and no event. Drafts are resolved against the rows as recorded, then turned into events without sealing.
- **S6** Missing record: "now writes events the record lacks". Otherwise a different effect count and different `reads`, `answers` or `effects` of the decision record are each a difference.
- **S7** The events a reaction wrote are offered to the reactions again, one level deeper.
- **S8** The recorded groups not matched are counted.
- **S9** The difference reads "N recorded reaction decisions were not re-decided".

<!-- src: packages/core/src/replay/replay-reactions.ts:36-53, packages/core/src/replay/replay-reactions.ts:108-119, packages/core/src/replay/replay-reactions.ts:120, packages/core/src/replay/replay-reactions.ts:121-146, packages/core/src/replay/replay-reactions.ts:150-192, packages/core/src/replay/replay-reactions.ts:194-208, packages/core/src/replay/replay-reactions.ts:210, packages/core/src/replay/replay-reactions.ts:215-217 -->

## Settings and limits

- At most `8` levels of reactions to reactions in one replay.

<!-- src: packages/core/src/reactions/max-reaction-depth.ts:2 -->

## Where to go next

- [Replay events into rows](replay-events-into-rows.md): the target and the prepare of the command.
- [Refuse a read the replay cannot answer](refuse-a-read-the-replay-cannot-answer.md): the reads the as-of view refuses.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
