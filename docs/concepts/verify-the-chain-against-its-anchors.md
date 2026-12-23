# Verify the chain against its anchors

<!-- page: template=flow-page/1 head=a1eff492 -->

A tool compares the newest anchor of each anchored stream in the ledger sinks with the event chain of its scope. It names a chain that was rewritten, cut or restored from an older copy.

<!-- src: packages/core/src/anchors/verify-anchors.ts:16-88, packages/core/src/anchors/verify-newest-anchor.ts:5-38, packages/core/src/anchors/anchor-finding.ts:1-23 -->

Reached from: [Find the scopes behind their anchors](find-the-scopes-behind-their-anchors.md), [Verify ledger anchors](../../packages/cli/docs/flows/verify-ledger-anchors.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool calls verifyAnchors"])
  S1{"Sinks readable?"}
  S2{"Scope of the anchor resolves?"}
  S3{"Event exists at the newest anchored position?"}
  S4{"Hash and stream equal the newest anchor?"}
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
| E1 | `ok` | The newest anchor of every anchored stream matches and every head is at or past its newest anchor, or the sinks hold no anchor. | A verdict with no finding and the count of anchors compared: one per anchored stream. | [anchors-restore.test.ts](../../packages/testing/test/kernel/anchors-restore.test.ts): "connect and verification name the rewound scope"; [anchors-verify.test.ts](../../packages/testing/test/kernel/anchors-verify.test.ts): "a chain with its newest anchor verifies, and a scope the lookup does not answer is unresolved"; "each anchored stream's newest anchor is read once, and an older anchor of a stream is not" |
| E2 | `ok` | No event sits at the newest anchored position of a stream: the first event at or after it lies past it, or none does. | A finding `missing` with the scope id and the position: the chain was rewound, a stream was removed or events were removed. | [anchors-verify.test.ts](../../packages/testing/test/kernel/anchors-verify.test.ts): "a newest anchor past the head is missing and behind"; "a whole anchored stream that was deleted is missing"; [verify-newest-anchor.test.ts](../../packages/core/src/anchors/verify-newest-anchor.test.ts): "a first event past the position is missing"; "no event at or after the position is missing, and the head is not read" |
| E3 | `ok` | The event at the newest anchored position of a stream has another hash or another stream. | A finding `mismatch` with the anchored hash and the hash found: the chain was rewritten. | [anchors-verify.test.ts](../../packages/testing/test/kernel/anchors-verify.test.ts): "a forged hash at the newest anchored position is a mismatch"; "a rewritten stream that does not hold the scope newest anchor is a mismatch"; [verify-newest-anchor.test.ts](../../packages/core/src/anchors/verify-newest-anchor.test.ts): "another hash is a mismatch"; "another stream is a mismatch" |
| E4 | `ok` | The scope's newest anchor is missing and the head of the scope lies below it. | A finding `behind` with the head, or null for an empty scope, and the newest anchored position: the database was restored from an older copy. | [anchors-verify.test.ts](../../packages/testing/test/kernel/anchors-verify.test.ts): "a newest anchor past the head is missing and behind"; "a scope restored to before its first event is behind with a null head" |
| E5 | `ok` | The lookup does not answer a scope that has anchors. | The scope id in `unresolved`: the scope is deleted or not served here. Its anchors are not compared. | [anchors-verify.test.ts](../../packages/testing/test/kernel/anchors-verify.test.ts): "a chain with its newest anchor verifies, and a scope the lookup does not answer is unresolved" |
| E6 | `passed through` | A sink cannot be read, the lookup fails or a read of events fails. | The error of the failed part, unchanged. | `packages/core/src/anchors/verify-anchors.ts:30,47,61-85` |

<!-- src: packages/core/src/anchors/verify-anchors.ts:28-45, packages/core/src/anchors/verify-anchors.ts:46-47, packages/core/src/anchors/verify-anchors.ts:61-70, packages/core/src/anchors/verify-newest-anchor.ts:15-23, packages/core/src/anchors/verify-newest-anchor.ts:24-36, packages/core/src/anchors/verify-anchors.ts:71-82, packages/core/src/anchors/verify-anchors.ts:53-56, packages/core/src/anchors/verify-anchors.ts:30, packages/core/src/anchors/verify-anchors.ts:47, packages/core/src/anchors/verify-anchors.ts:61-85, packages/core/src/anchors/anchor-finding.ts:1-23, packages/testing/test/kernel/anchors-verify.test.ts:63, packages/testing/test/kernel/anchors-verify.test.ts:84, packages/testing/test/kernel/anchors-verify.test.ts:93, packages/testing/test/kernel/anchors-verify.test.ts:109, packages/testing/test/kernel/anchors-verify.test.ts:118, packages/testing/test/kernel/anchors-verify.test.ts:133, packages/testing/test/kernel/anchors-verify.test.ts:233, packages/testing/test/kernel/anchors-restore.test.ts:65, packages/core/src/anchors/verify-newest-anchor.test.ts:35, packages/core/src/anchors/verify-newest-anchor.test.ts:47, packages/core/src/anchors/verify-newest-anchor.test.ts:59, packages/core/src/anchors/verify-newest-anchor.test.ts:64, packages/core/src/anchors/verify-newest-anchor.test.ts:73 -->

## Steps

- **S1** Every anchor record of every sink is read, and per scope the newest anchor of each anchored stream is held; an older anchor of the same stream is dropped. Where sinks hold different hashes at the same newest position of a stream, each distinct hash is kept and compared once.
- **S2** Scopes the lookup answers are compared; the others are listed as unresolved.
- **S3** Anchors are taken in position order. One read-only unit per scope makes one read per anchor: the first event at or after the anchored position, transient records included.
- **S4** That event must sit at the anchored position, and its hash and stream type and id must equal the anchor's.
- **S5** When the scope's newest anchor is missing, the head is read and must be at or past that anchor, so a chain rewound inside the placement is found even when its links are consistent. The head is read only then. One scope can give several findings.

<!-- src: packages/core/src/anchors/verify-anchors.ts:28-45, packages/core/src/anchors/verify-anchors.ts:46-56, packages/core/src/anchors/verify-anchors.ts:57-70, packages/core/src/anchors/verify-newest-anchor.ts:15-36, packages/core/src/anchors/verify-anchors.ts:71-82, packages/core/src/anchors/verify-anchors.ts:8-14 -->

## Settings and limits

- No setting shapes this flow.
- An anchor older than its stream's newest is not compared (decision 454): an older event changed while the links after it were left broken is found only by recomputing the chain, which `keelwerk db verify` does not do yet, and a change after a stream's newest anchor is not found. The count of reads is bounded by the number of anchored streams, not by uptime.
- Every call reads the ledger whole, every generation of each file sink.

<!-- src: packages/core/src/anchors/verify-anchors.ts:16-23, packages/core/src/anchors/verify-anchors.ts:28-45, packages/core/src/ledger/read-ledger.ts:65-88 -->

## Where to go next

- [Find the scopes behind their anchors](find-the-scopes-behind-their-anchors.md): the quick check at connect.
- [Anchor the scopes of a batch](anchor-the-scopes-of-a-batch.md): how the anchors are written.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
