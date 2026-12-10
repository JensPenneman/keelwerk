# Hold and record the replay ledger

<!-- page: template=flow-page/1 head=a1eff492 -->

At the start, after a restore, the process copies the erasures and key tombstones its sinks hold into the control ledger, shreds again the keys of unfinished erasures and holds their tenants.

<!-- src: packages/core/src/runtime/replay-ledger.ts:27-57, packages/core/src/runtime/restore-check.ts:96-137 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The restore check calls replayLedger"])
  S1{"Probes of the ledger succeed?"}
  S2{"Value keys of touched scopes destroy?"}
  S3{"Missing records append?"}
  S4{"Epoch bumps of the check pass?"}
  S5{"Unfinished erasures read?"}
  S6["Shred the keys of each unfinished erasure"]
  S7["Hold every tenant with an unfinished erasure"]
  E1(["E1: passed through"])
  E2(["E2: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 -->|"no"| E1
  S5 -->|"yes"| S6
  S6 --> S7
  S7 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2 neutral
  class E1 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | A probe, a key destroy, a tenant lookup, an append, an epoch bump or the read of unfinished erasures fails. | No HTTP answer. The start fails with that error, and the next start finds the same restore again. | [replay-ledger-hold.test.ts](../../packages/core/src/runtime/replay-ledger-hold.test.ts): "a probe or an append of step (b) that fails fails the replay"; "a value key that cannot be destroyed fails the replay, so the restore is found again" |
| E2 | `continues` | The unfinished erasures are replayed, each failure logged, and the held tenants are known. | No HTTP answer. `reconciled` and `held`, two sets of tenant ids; the restore check builds the hold from `held`. | [replay-ledger-hold.test.ts](../../packages/core/src/runtime/replay-ledger-hold.test.ts): "every tenant with an unfinished erasure is held, whichever way its record came"; [replay-ledger.test.ts](../../packages/core/src/runtime/replay-ledger.test.ts): "one failing record is logged with tenant and command id and the rest go on" |

<!-- src: packages/core/src/runtime/replay-ledger.ts:82-134, packages/core/src/runtime/replay-ledger.ts:136-167, packages/core/src/runtime/replay-ledger.ts:168-175, packages/core/src/runtime/replay-ledger.ts:177-218, packages/core/src/runtime/restore-check.ts:127-131, packages/core/src/runtime/replay-ledger-hold.test.ts:61, packages/core/src/runtime/replay-ledger-hold.test.ts:69, packages/core/src/runtime/replay-ledger-hold.test.ts:13, packages/core/src/runtime/replay-ledger.test.ts:137 -->

## Steps

- **S1** Records of the sinks, in pages of 500, are looked up in the control ledger by `find`. A record it lacks is missing; its tenant or scope is `reconciled`.
- **S2** For each scope the check bumped or reconciled, every tombstone of the scope, missing ones included, destroys its value key again in the scope's unit.
- **S3** Missing records are appended after S2: an erasure with its subject in canonical form, a tombstone as it is. The append makes a tenant reconciled for good.
- **S4** `beforeKeys` runs here: the effects a restore left requested are enqueued again, then the epoch bumps are applied.
- **S5** The unfinished erasures, those with no completion at their tenant's epoch, are read in pages of 500.
- **S6** Each erasure shreds the subject's data keys in the tenant's unit; tombstones the ledger lacks go to the ledger and to every sink. A failure is logged with tenant id and command id, and the next erasure runs.
- **S7** Every tenant with an unfinished erasure is held and warned once. The hold refuses its calls with `core.unavailable` until none is left. A boot whose erasures are finished opens no writing unit.

<!-- src: packages/core/src/runtime/replay-ledger.ts:121-134, packages/core/src/runtime/replay-ledger.ts:136-167, packages/core/src/runtime/replay-ledger.ts:168-174, packages/core/src/runtime/restore-check.ts:104-131, packages/core/src/runtime/replay-ledger.ts:187-191, packages/core/src/runtime/replay-ledger.ts:192-208, packages/core/src/runtime/replay-ledger.ts:215-218, packages/core/src/control/create-restore-hold.ts:5-15, packages/core/src/runtime/replay-ledger.test.ts:15 -->

## Settings and limits

- At most `500` records per page when probing the ledger, reading tombstones and reading unfinished erasures.

<!-- src: packages/core/src/runtime/replay-ledger.ts:14, packages/core/src/runtime/replay-ledger.ts:124, packages/core/src/runtime/replay-ledger.ts:156-159, packages/core/src/runtime/replay-ledger.ts:190 -->

## Where to go next

- [Hold and restore a backend](hold-and-restore-a-backend.md): how a held tenant is refused.
- [Manage keys and the ledger](manage-keys-and-the-ledger.md): the key shred and the ledger records used here.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
