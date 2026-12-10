# Erase an effect

<!-- page: template=flow-page/1 head=a1eff492 -->

An effect that names the subject is settled if it is still open, and the keys of its secret members are destroyed.

<!-- src: packages/core/src/subjects/erase-effect.ts:35-47 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Erase a subject](erase-a-subject.md).

An effect is an outside side effect that a decision asks for. The function runs in a writing tenant unit and answers whether it changed anything; a second call changes nothing.

<!-- src: packages/core/src/subjects/erase-effect.ts:35-47 -->

## Diagram

```mermaid
flowchart TD
  START(["An effect names the subject"])
  S1{"Effect row is found under the lock?"}
  S2["Note the secret keys of input and output"]
  S3{"Effect is still requested?"}
  S4{"An attempt started and has no end?"}
  S5["Settle it as abandoned, outcome unknown"]
  S6["Settle it as failed, key destroyed"]
  S7["Destroy the noted keys"]
  E1(["E1: continues"])
  E2(["E2: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| S7
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 --> S7
  S6 --> S7
  S7 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The effect row is gone. | No answer is sent here; the function returns `false`. | none |
| E2 | `continues` | The effect is settled or its keys are destroyed. | No answer is sent here; the function returns `true` when it settled the effect or destroyed a key, `false` otherwise. | none |

<!-- src: packages/core/src/subjects/erase-effect.ts:58, packages/core/src/subjects/erase-effect.ts:93-101 -->

## Steps

- **S1** The row of `core.effect` is read with `forUpdate`, so the end of a running attempt waits and then finds the effect settled.
- **S2** The key ids come from the stored input and output members and go to `onValueKeys` before anything is settled, so no key dies without its tombstone.
- **S3** Only an effect with the status `requested` is settled.
- **S4** An attempt of the executor that started and has no end record may have reached its destination.
- **S5** The effect settles as `abandoned` with `core.effect_outcome_unknown`.
- **S6** An external effect, or an executor effect with no attempt open, settles as `failed` with `core.key_destroyed`. The continuation runs with the outcome; one that cannot be enqueued is left out, so the effect never stays `requested` with its secrets open. A deadline timer is cancelled.
- **S7** The noted value keys are destroyed.

<!-- src: packages/core/src/subjects/erase-effect.ts:49-58, packages/core/src/subjects/erase-effect.ts:59-65, packages/core/src/subjects/erase-effect.ts:67, packages/core/src/subjects/erase-effect.ts:68-69, packages/core/src/subjects/erase-effect.ts:70-92, packages/core/src/subjects/erase-effect.ts:93-98, packages/core/src/subjects/erase-effect.ts:100-101 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/subjects/erase-effect.ts:47-102 -->

## Where to go next

- [Erase a stream](erase-a-stream.md): the same step for an entity row.
- [Erase a subject](erase-a-subject.md): every step of an erasure.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
