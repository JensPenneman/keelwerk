# Explain a command and its effects

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator's trace request names a command, an event or an effect; the answer is the command's tree with each effect and its status.

<!-- src: packages/core/src/explain/trace-command.ts:127-164, packages/core/src/explain/answer-explain.ts:71-78 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Settle an effect](settle-an-effect.md).

The trace reads the scope and writes nothing. Its tree holds the command's events, its decision, its effects with their outcomes and the commands they caused.

## Diagram

```mermaid
flowchart TD
  START(["An operator asks for a trace"])
  S1{"Id is the stream of an effect?"}
  S2{"A command has this id?"}
  S3{"An event has this id?"}
  S4["Read the tree of the command"]
  E1(["E1: ok 200"])
  E2(["E2: core.not_found 404"])
  START --> S1
  S1 -->|"yes"| S4
  S1 -->|"no"| S2
  S2 -->|"yes"| S4
  S2 -->|"no"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| E2
  S4 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The id names an effect, a command or an event of the scope's chain. | 200 with `mode: 'trace'`, `requested` (kind and id) and the tree of the command. | [explain-effects.test.ts](../../packages/testing/test/kernel/explain-effects.test.ts): "a trace of the effect id leads to the command, whose effect shows its status" |
| E2 | `core.not_found` | No effect, command or event of the scope has the id. | 404: "The scope's chain holds no command, event or effect with id <id>." | none |

<!-- src: packages/core/src/explain/trace-command.ts:133-164, packages/core/src/explain/answer-explain.ts:71-78, packages/testing/test/kernel/explain-effects.test.ts:75 -->

## Steps

- **S1** Only a UUID can name an effect, because the stream id of an effect is a UUID column on SQL stores. The `requested` kind is then `effect`.
- **S2** The id of a command gives the tree of that command, with kind `command`.
- **S3** The id of an event gives the tree of the command that wrote it, with kind `event`.
- **S4** The tree is always the one of the command. Each effect shows its `type`, its `status` from the effect's records and its events. Commands caused by the effect or the command nest below, down to 16 levels, each visited once.

<!-- src: packages/core/src/explain/trace-command.ts:14-22, packages/core/src/explain/trace-command.ts:65-125, packages/core/src/explain/trace-command.ts:133-164 -->

## Settings and limits

- At most `16` levels of nested commands in one trace.
- The events of a command are read in pages of `500`.

<!-- src: packages/core/src/explain/trace-command.ts:10-16 -->

## Where to go next

- [Settle an effect](settle-an-effect.md): how an effect gets the status that the trace shows.
- [Run an effect job](run-an-effect-job.md): the attempts behind an effect.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
