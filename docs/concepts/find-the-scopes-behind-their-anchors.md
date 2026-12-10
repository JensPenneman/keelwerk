# Find the scopes behind their anchors

<!-- page: template=flow-page/1 head=a1eff492 -->

At connect, a tool compares the head of each anchored scope with its newest anchor, and lists the scopes whose head lies below it: scopes restored from an older copy.

<!-- src: packages/core/src/anchors/connect-rewind-check.ts:3-33, packages/core/src/anchors/newest-anchors.ts:5-13 -->

Reached from: [Verify the chain against its anchors](verify-the-chain-against-its-anchors.md), [Start and stop the runtime](start-and-stop-the-runtime.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool calls connectRewindCheck"])
  S1{"Sinks hold an anchor?"}
  S2{"Sinks and scopes readable?"}
  S3{"Any head below its newest anchor?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: passed through"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E3
  S2 -->|"yes"| S3
  S3 -->|"no"| E1
  S3 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
  class E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | There is no sink, no sink holds an anchor, or every anchored scope has a head at or past its newest anchor. | An empty list. | [anchors-restore.test.ts](../../packages/testing/test/kernel/anchors-restore.test.ts): "connect and verification name the rewound scope" |
| E2 | `ok` | At least one scope has a head below its newest anchor. | The ids of those scopes. The caller logs them; `keelwerk doctor` lists them and `keelwerk db verify` fails on them. | [anchors-restore.test.ts](../../packages/testing/test/kernel/anchors-restore.test.ts): "connect and verification name the rewound scope"; [anchors-verify.test.ts](../../packages/testing/test/kernel/anchors-verify.test.ts): "a chain with its anchors verifies; a forged hash, a missing position and a head behind the anchor are named" |
| E3 | `passed through` | A sink cannot be read, or the lookup of the scopes or a head read fails. | The error of the failed part, unchanged. | `packages/core/src/anchors/connect-rewind-check.ts:16-33` |

<!-- src: packages/core/src/anchors/connect-rewind-check.ts:16-18, packages/core/src/anchors/connect-rewind-check.ts:19-32, packages/core/src/anchors/newest-anchors.ts:7-12, packages/testing/test/kernel/anchors-restore.test.ts:65, packages/testing/test/kernel/anchors-verify.test.ts:7 -->

## Steps

- **S1** The newest anchor of a scope is the one at its highest position across every sink.
- **S2** Only scopes that have an anchor are looked up. A scope that is no longer served here is skipped. A sink that cannot be read is an error for the caller to handle.
- **S3** A scope with no event has the head 0. Its head is below any anchor.

<!-- src: packages/core/src/anchors/newest-anchors.ts:7-12, packages/core/src/anchors/connect-rewind-check.ts:3-11, packages/core/src/anchors/connect-rewind-check.ts:22-30 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/anchors/connect-rewind-check.ts:12-33 -->

## Where to go next

- [Verify the chain against its anchors](verify-the-chain-against-its-anchors.md): the full comparison, event by event.
- [Anchor the scopes of a batch](anchor-the-scopes-of-a-batch.md): how the anchors are written.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
