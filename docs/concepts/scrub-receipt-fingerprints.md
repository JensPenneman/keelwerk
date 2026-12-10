# Scrub receipt fingerprints

<!-- page: template=flow-page/1 head=a1eff492 -->

An erasure overwrites the fingerprint of every kept command receipt that may hold a digest of the subject's input.

<!-- src: packages/core/src/subjects/scrub-receipt-fingerprints.ts:11-20 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Erase the principals of a subject](erase-the-principals-of-a-subject.md), [Erase a subject](erase-a-subject.md).

The stored outcome of such a receipt stays. A retry of the command meets `core.idempotency_mismatch` and never runs twice. The receipt of `core.eraseSubject` keeps its fingerprint.

<!-- src: packages/core/src/subjects/scrub-receipt-fingerprints.ts:11-20, packages/core/src/subjects/erased-fingerprint.ts:1-6 -->

## Diagram

```mermaid
flowchart TD
  START(["An erasure scrubs kept receipts"])
  S1{"The app has a receipt entity?"}
  S2["Read receipts by command id"]
  S3{"Any receipt needs a new fingerprint?"}
  S4["Write the fingerprint erased"]
  E1(["E1: nothing to do"])
  E2(["E2: nothing to do"])
  E3(["E3: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `nothing to do` | The app has no `core.commandReceipt` entity. | No HTTP answer. The function answers 0. | `packages/core/src/subjects/scrub-receipt-fingerprints.ts:26-27` |
| E2 | `nothing to do` | Every receipt read is a receipt of `core.eraseSubject` or holds `erased` already. | No HTTP answer. Nothing is written and the function answers 0. | [erasure-receipt-scrub.test.ts](../../packages/testing/test/kernel/erasure-receipt-scrub.test.ts): "a second run scrubs nothing"; [erasure-receipt-scrub.test.ts](../../packages/testing/test/kernel/erasure-receipt-scrub.test.ts): "the receipt of a command that touched no stream of the subject keeps its fingerprint" |
| E3 | `done` | The receipts that needed it are rewritten. | No HTTP answer. The function answers the number of rows changed. | [erasure-receipt-scrub.test.ts](../../packages/testing/test/kernel/erasure-receipt-scrub.test.ts): "an erasure scrubs the fingerprint of another principal's command that wrote in the subject's stream"; [erasure-receipt-scrub.test.ts](../../packages/testing/test/kernel/erasure-receipt-scrub.test.ts): "a retry of that command answers core.idempotency_mismatch" |

<!-- src: packages/core/src/subjects/scrub-receipt-fingerprints.ts:26-27, packages/core/src/subjects/scrub-receipt-fingerprints.ts:38-48, packages/core/src/subjects/scrub-receipt-fingerprints.ts:53, packages/testing/test/kernel/erasure-receipt-scrub.test.ts:67, packages/testing/test/kernel/erasure-receipt-scrub.test.ts:91, packages/testing/test/kernel/erasure-receipt-scrub.test.ts:108, packages/testing/test/kernel/erasure-receipt-scrub.test.ts:126 -->

## Steps

- **S1** The entity `core.commandReceipt` is looked up in the registry.
- **S2** The command ids are taken in chunks of 500. Each chunk is read in pages of 500, archived rows included.
- **S3** A receipt is skipped when its action is the erasure action or its fingerprint is `erased` already, so a second call writes nothing.
- **S4** Each row is rewritten with `erased` as fingerprint and its version raised by one, expecting the version it was read at. `erased` is never 64 hexadecimal characters, so no input matches it.

<!-- src: packages/core/src/subjects/scrub-receipt-fingerprints.ts:26, packages/core/src/subjects/scrub-receipt-fingerprints.ts:29-37, packages/core/src/subjects/scrub-receipt-fingerprints.ts:38-40, packages/core/src/subjects/scrub-receipt-fingerprints.ts:41-47, packages/core/src/subjects/erased-fingerprint.ts:1-6 -->

## Settings and limits

- At most 500 command ids and 500 receipts are handled in one chunk or page.

<!-- src: packages/core/src/subjects/scrub-receipt-fingerprints.ts:6, packages/core/src/subjects/scrub-receipt-fingerprints.ts:29-35 -->

## Where to go next

- [Erase the principals of a subject](erase-the-principals-of-a-subject.md): the purge this step follows.
- [Erase a subject](erase-a-subject.md): every step of an erasure.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
