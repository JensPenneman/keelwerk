# Verify the chain against its anchors

<!-- page: template=flow-page/1 head=a1eff492 -->

A tool compares each anchored position of the ledger sinks with the event chain of its scope. It names a chain that was rewritten, cut or restored from an older copy.

<!-- src: packages/core/src/anchors/verify-anchors.ts:22-96, packages/core/src/anchors/anchor-finding.ts:1-23 -->

Reached from: [Find the scopes behind their anchors](find-the-scopes-behind-their-anchors.md), [Verify ledger anchors](../../packages/cli/docs/flows/verify-ledger-anchors.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool calls verifyAnchors"])
  S1{"Sinks readable?"}
  S2{"Scope of the anchor resolves?"}
  S3{"Event exists at the anchored position?"}
  S4{"Hash and stream equal the anchor?"}
  S5{"Head at or past the newest anchor?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  E5(["E5: ok"])
  E6(["E6: passed through"])
  START --> S1
  S1 -->|"no"| E6
  S1 -->|"yes"| S2
  S2 -->|"no"| E5
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4,E5 ok
  class E6 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | Every anchored position matches and every head is at or past its newest anchor, or the sinks hold no anchor. | A verdict with no finding and the count of anchored positions checked. | [anchors-restore.test.ts](../../packages/testing/test/kernel/anchors-restore.test.ts): "connect and verification name the rewound scope" |
| E2 | `ok` | No event sits at an anchored position. | A finding `missing` with the scope id and the position: the chain was rewound or events were removed. | [anchors-verify.test.ts](../../packages/testing/test/kernel/anchors-verify.test.ts): "a chain with its anchors verifies; a forged hash, a missing position and a head behind the anchor are named" |
| E3 | `ok` | The event at an anchored position has another hash or another stream. | A finding `mismatch` with the anchored hash and the hash found: the chain was rewritten. | [anchors-verify.test.ts](../../packages/testing/test/kernel/anchors-verify.test.ts): "a chain with its anchors verifies; a forged hash, a missing position and a head behind the anchor are named" |
| E4 | `ok` | The head of the scope lies below its newest anchor. | A finding `behind` with the head, or null for an empty scope, and the newest anchored position: the database was restored from an older copy. | [anchors-verify.test.ts](../../packages/testing/test/kernel/anchors-verify.test.ts): "a chain with its anchors verifies; a forged hash, a missing position and a head behind the anchor are named" |
| E5 | `ok` | The lookup does not answer a scope that has anchors. | The scope id in `unresolved`: the scope is deleted or not served here. Its anchors are not compared. | [anchors-verify.test.ts](../../packages/testing/test/kernel/anchors-verify.test.ts): "a chain with its anchors verifies; a forged hash, a missing position and a head behind the anchor are named" |
| E6 | `passed through` | A sink cannot be read, the lookup fails or a read of events fails. | The error of the failed part, unchanged. | `packages/core/src/anchors/verify-anchors.ts:39-48,60-68,82-92` |

<!-- src: packages/core/src/anchors/verify-anchors.ts:26-37, packages/core/src/anchors/verify-anchors.ts:39-48, packages/core/src/anchors/verify-anchors.ts:60-68, packages/core/src/anchors/verify-anchors.ts:69-80, packages/core/src/anchors/verify-anchors.ts:82-92, packages/core/src/anchors/verify-anchors.ts:95, packages/core/src/anchors/anchor-finding.ts:1-23, packages/testing/test/kernel/anchors-verify.test.ts:7, packages/testing/test/kernel/anchors-restore.test.ts:65 -->

## Steps

- **S1** Every anchor record of every sink is collected per scope. An anchor that appears in several sinks counts once.
- **S2** Scopes the lookup answers are compared; the others are listed as unresolved.
- **S3** Anchors are taken in position order. One read-only unit per scope reads the event at each position, transient records included.
- **S4** The hash and the stream type and id of the event must equal the anchor's.
- **S5** The head must be at or past the newest anchor, so a chain rewound inside the placement is found even when its links are consistent. One scope can give several findings.

<!-- src: packages/core/src/anchors/verify-anchors.ts:26-37, packages/core/src/anchors/verify-anchors.ts:39-58, packages/core/src/anchors/verify-anchors.ts:60-80, packages/core/src/anchors/verify-anchors.ts:82-92, packages/core/src/anchors/verify-anchors.ts:12-21 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/anchors/verify-anchors.ts:22-96 -->

## Where to go next

- [Find the scopes behind their anchors](find-the-scopes-behind-their-anchors.md): the quick check at connect.
- [Anchor the scopes of a batch](anchor-the-scopes-of-a-batch.md): how the anchors are written.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
