# Replay events into rows

<!-- page: template=flow-page/1 head=a1eff492 -->

A re-decide replays a recorded command against the rows as they stood: it loads the target, then runs the recorded prepare, and nothing is written.

<!-- src: packages/core/src/replay/replay-target.ts:9-44, packages/core/src/replay/replay-declared-prepare.ts:8-46, packages/core/src/replay/replay-prepare.ts:39-92 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A re-decide replays a recorded command"])
  S1{"Action is an entity command?"}
  S2{"Entity of the action is in the registry?"}
  S3{"Target row loads as recorded?"}
  S4{"Action declares a prepare?"}
  S5{"Record holds a prepare record?"}
  S6["Run the prepare in the as-of view"]
  S7{"Each perform matches a recorded effect?"}
  S8{"Recorded effect row has settled?"}
  S9{"Prepare handler runs to its end?"}
  E1(["E1: core.internal 500"])
  E2(["E2: passed through"])
  E3(["E3: continues"])
  E4(["E4: core.unsupported 422"])
  E5(["E5: core.internal 500"])
  E6(["E6: core.unsupported 422"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S4
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 --> S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 -->|"no"| E6
  S8 -->|"yes"| S9
  S9 -->|"no"| E2
  S9 -->|"yes"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E7 neutral
  class E1,E2,E4,E5,E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The command is an entity command and its entity is not in the registry. | 500: "`<action ref>` is an entity command without an entity." | `packages/core/src/replay/replay-target.ts:25-29` |
| E2 | `passed through` | The target load or the prepare handler throws. | The error of the load or the handler, unchanged. | `packages/core/src/replay/replay-target.ts:30-42`; `packages/core/src/replay/replay-prepare.ts:80` |
| E3 | `continues` | The action declares no prepare. | No HTTP answer. Decide goes on with no prepared value; a record that ran a prepare adds the difference "the recorded decision ran prepare; this build has none". | `packages/core/src/replay/drive-decision.ts:132-137`; `packages/core/src/replay/replay-declared-prepare.ts:28` |
| E4 | `core.unsupported` | The action declares a prepare and the record holds no prepare record. | 422 with details `replay: unsupported`: "the record holds no prepare record (written before prepare was recorded)". | `packages/core/src/replay/replay-declared-prepare.ts:30-34` |
| E5 | `core.internal` | A perform has another effect id, no recorded row, or another request than the record holds. | 500: "The re-decide diverged from the record:" and the reason, details `replay: mismatch`; the re-decide reports a difference. | [redecide-prepare.test.ts](../../packages/testing/test/kernel/redecide-prepare.test.ts): "a prepare that now performs an effect of another type differs although the effect id is the same"; "a prepare that now performs the same effect with another input differs" |
| E6 | `core.unsupported` | The recorded effect row is still `requested`. | 422 with details `replay: unsupported`: "the inline effect" and its id "has not settled". | [redecide-prepare.test.ts](../../packages/testing/test/kernel/redecide-prepare.test.ts): "an inline effect row still requested refuses: cannot re-decide" |
| E7 | `continues` | The prepare ends and its reads, answers and effect ids are taken. | No HTTP answer. The value, the re-decided record, the flags and the request; decide reads the value as `ctx.prepared`. | [redecide-prepare.test.ts](../../packages/testing/test/kernel/redecide-prepare.test.ts): "a prepare that loads and performs an inline effect re-decides: reads, answers and effect ids as recorded, the executor not run again" |

<!-- src: packages/core/src/replay/replay-target.ts:25-29, packages/core/src/replay/replay-target.ts:30-42, packages/core/src/replay/replay-prepare.ts:80, packages/core/src/replay/replay-declared-prepare.ts:25-29, packages/core/src/replay/replay-declared-prepare.ts:30-34, packages/core/src/replay/replayed-perform.ts:34-50, packages/core/src/replay/replay-mismatch.ts:8-15, packages/core/src/replay/replayed-perform.ts:51-53, packages/core/src/replay/replay-unsupported.ts:8-15, packages/core/src/replay/replay-prepare.ts:82-91, packages/testing/test/kernel/redecide-prepare.test.ts:109, packages/testing/test/kernel/redecide-prepare.test.ts:124, packages/testing/test/kernel/redecide-prepare.test.ts:203, packages/testing/test/kernel/redecide-prepare.test.ts:50, packages/core/src/replay/replay-target.ts:25-29, packages/core/src/replay/replay-target.ts:30-42, packages/core/src/replay/replay-prepare.ts:80, packages/testing/test/kernel/redecide.test.ts:113, packages/core/src/replay/replay-declared-prepare.ts:30-34, packages/core/src/replay/drive-decision.ts:132-137, packages/core/src/replay/replay-declared-prepare.ts:28 -->

## Steps

- **S1** A command is an entity command when `action.instance` is set. Any other command has no target.
- **S2** The entity the action names must be in the registry of the app.
- **S3** `replayTarget` loads the target in the as-of view, at the position of the record's first read, and adds that read to the reads.
- **S4** The prepare of a build is replayed from the record, so its value is what decide sees as `ctx.prepared`.
- **S5** A record written before prepares were recorded holds none and is refused as unsupported.
- **S6** `replayPrepare` answers loads from `record.reads` and ids and random values from `record.answers`. No unit opens per request and nothing is written.
- **S7** The n-th perform takes the effect id of scope, command id and n, which must equal the n-th recorded id. The recorded row is read in the real unit; the executor never runs again.
- **S8** The row is compared by effect type and input, and by presence for personal members when `personalByPresence` is set.
- **S9** The handler's own error is thrown as it is.

<!-- src: packages/core/src/replay/replay-target.ts:25, packages/core/src/replay/replay-target.ts:26-29, packages/core/src/replay/replay-target.ts:9-16, packages/core/src/replay/replay-declared-prepare.ts:8-13, packages/core/src/replay/replay-declared-prepare.ts:30-34, packages/core/src/replay/replay-prepare.ts:40-44, packages/core/src/replay/replayed-perform.ts:12-19, packages/core/src/replay/replayed-perform.ts:41-50, packages/core/src/replay/replay-prepare.ts:44 -->

## Settings and limits

- `personalByPresence`: option of a re-decide; personal members of an effect input are compared by presence, not by value.

<!-- src: packages/core/src/replay/replay-prepare.ts:27-28, packages/core/src/replay/replayed-perform.ts:47-49 -->

## Where to go next

- [Replay the inline reactions of a command](replay-the-inline-reactions-of-a-command.md): the reactions the command triggered.
- [Refuse a read the replay cannot answer](refuse-a-read-the-replay-cannot-answer.md): the reads the as-of view refuses.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
