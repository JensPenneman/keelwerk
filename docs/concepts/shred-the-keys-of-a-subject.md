# Shred the keys of a subject

<!-- page: template=flow-page/1 head=a1eff492 -->

An erasure destroys the data keys of one subject in a tenant unit and answers one `keyTombstone` record for each destroyed key.

<!-- src: packages/core/src/keys/shred-subject.ts:8-15, packages/core/src/keys/shred-step.ts:15-26 -->

Reached from: [Manage keys and the ledger](manage-keys-and-the-ledger.md), [Hold and record the replay ledger](hold-and-record-the-replay-ledger.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["An erasure calls shredStep"])
  S1{"Subject is the decoy subject?"}
  S2{"Unit is a tenant unit?"}
  S3{"Data keys destroyed and read back?"}
  S4["Create a data key for the subject"]
  S5["Shred again and make the tombstones"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: passed through"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"store error"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The subject is the reserved decoy subject, in any spelling. | 500 with code `core.internal`: "The reserved decoy subject is never shredded." Its key stays. | [shred-subject.test.ts](../../packages/core/src/keys/shred-subject.test.ts): "the reserved decoy subject is refused in either spelling, and its key stays" |
| E2 | `core.internal` | The unit is not a tenant unit. | 500 with code `core.internal`: "A subject is shredded in a tenant unit." | [shred-subject.test.ts](../../packages/core/src/keys/shred-subject.test.ts): "a unit that is not a tenant unit is refused" |
| E3 | `passed through` | The key store fails in a shred, a read of the destroyed keys or the creation of the data key. | The store's error, unchanged. | `packages/core/src/keys/shred-subject.ts:27-28`; `packages/core/src/keys/shred-step.ts:34` |
| E4 | `ok` | Both passes end. | No HTTP answer. A list of `keyTombstone` records with `reason` `erasure`, one for each key destroyed by this pass or an earlier one. | [shred-subject.test.ts](../../packages/core/src/keys/shred-subject.test.ts): "answers one tombstone per destroyed key, and the same ones on the second call" |

<!-- src: packages/core/src/keys/shred-subject.ts:23-25, packages/core/src/keys/shred-subject.ts:26, packages/core/src/keys/shred-subject.ts:27-29, packages/core/src/keys/shred-step.ts:31-36, packages/core/src/keys/shred-subject.ts:30-38, packages/core/src/keys/shred-subject.test.ts:118, packages/core/src/keys/shred-subject.test.ts:110, packages/core/src/keys/shred-subject.test.ts:58, packages/core/src/keys/shred-subject.ts:30-31 -->

## Steps

- **S1** The decoy subject has a reserved id. Its key makes the lookup of an absent API key cost as much as a found one, so it is never shredded.
- **S2** A subject belongs to a tenant. A unit of any other level is refused.
- **S3** The shred destroys the subject's data keys, the unit's shredded keys are read, and the scope's cached keys are dropped.
- **S4** After the first shred a data key is created, so every erased subject keeps a shredded key row, one that never had a key included. A seal for it is refused from then on.
- **S5** The second shred destroys that key and answers a tombstone for every key destroyed by this pass or an earlier one, so a repeat gives the same key ids and a crash before the ledger append is repaired by running the step again.

<!-- src: packages/core/src/keys/shred-subject.ts:8-15, packages/core/src/keys/shred-subject.ts:26, packages/core/src/keys/shred-subject.ts:27-29, packages/core/src/keys/shred-step.ts:15-20, packages/core/src/keys/shred-step.ts:34-35, packages/core/src/keys/shred-subject.ts:9-13 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/keys/shred-step.ts:27-36 -->

## Where to go next

- [Hold and record the replay ledger](hold-and-record-the-replay-ledger.md): where the step runs again after a restore.
- [Write and read the ledger file](write-and-read-the-ledger-file.md): where the tombstones are recorded.
- [Manage keys and the ledger](manage-keys-and-the-ledger.md): the key service as a whole.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
