# Open a process subject

<!-- page: template=flow-page/1 head=a1eff492 -->

The sealed subject of a process job opens back to the instance key, or to nothing once the subject's keys are destroyed.

<!-- src: packages/core/src/encryption/open-process-subject.ts:9-17 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Seal a process subject](seal-a-process-subject.md), [Open a process state](open-a-process-state.md).

## Diagram

```mermaid
flowchart TD
  START(["A process job is read"])
  S1{"The key of the envelope exists?"}
  S2{"Envelope opens in its place?"}
  E1(["E1: continues"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The key is destroyed, because the subject is erased. | No answer is sent here; the function answers `undefined`. | [seal-process-subject.test.ts](../../packages/core/src/encryption/seal-process-subject.test.ts): "an erased subject seals to null and a sealed one no longer opens once its keys are destroyed" |
| E2 | `continues` | The stream or the event differs from the binding, or the envelope is a state envelope. | No answer is sent here; the function answers `undefined`. | [seal-process-subject.test.ts](../../packages/core/src/encryption/seal-process-subject.test.ts): "it opens only for its own stream and event" |
| E3 | `continues` | The key opens the envelope under its stream, event and field `$subject`. | No answer is sent here; the function answers the instance key. | [seal-process-subject.test.ts](../../packages/core/src/encryption/seal-process-subject.test.ts): "golden: the same envelope under a fixed key and nonce, and it opens to the subject" |

<!-- src: packages/core/src/keys/open-kwe.ts:16, packages/core/src/keys/open-kwe.ts:17-23, packages/core/src/encryption/open-process-subject.ts:15-16, packages/core/src/encryption/seal-process-subject.test.ts:25, packages/core/src/encryption/seal-process-subject.test.ts:41, packages/core/src/encryption/seal-process-subject.test.ts:53 -->

## Steps

- **S1** The key is read by the id in the envelope. A destroyed key reads as absent.
- **S2** The envelope opens when the key, the version, the binding and the padding all match; any difference gives `undefined`. Opening never throws.

<!-- src: packages/core/src/encryption/open-process-subject.ts:14-15, packages/core/src/keys/open-kwe.ts:7-24 -->

## Settings and limits

- No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/encryption/open-process-subject.ts:10-17 -->

## Where to go next

- [Seal a process subject](seal-a-process-subject.md): the write side of the job's subject.
- [Open a process state](open-a-process-state.md): the same opening for the cached state.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
