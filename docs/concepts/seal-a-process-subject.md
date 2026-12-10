# Seal a process subject

<!-- page: template=flow-page/1 head=a1eff492 -->

The subject of a process job is stored as its instance key sealed under the subject's own data key, so the job row holds no subject in the clear.

<!-- src: packages/core/src/encryption/seal-process-subject.ts:9-14 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Seal a process state](seal-a-process-state.md).

The envelope is bound to the namespace, the stream of the instance, the event the job answers and the field name `$subject`.

<!-- src: packages/core/src/encryption/process-subject-binding.ts:4-20 -->

## Diagram

```mermaid
flowchart TD
  START(["A process job is stored"])
  S1["Look up or create the data key"]
  S2{"Data key exists?"}
  S3["Seal the subject text under the key"]
  E1(["E1: continues"])
  E2(["E2: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The subject has no data key because it is erased. | No answer is sent here; the function answers `null`. | [seal-process-subject.test.ts](../../packages/core/src/encryption/seal-process-subject.test.ts): "an erased subject seals to null and a sealed one no longer opens once its keys are destroyed" |
| E2 | `continues` | The subject has a key, found or created. | No answer is sent here; the function answers the envelope. | [seal-process-subject.test.ts](../../packages/core/src/encryption/seal-process-subject.test.ts): "golden: the same envelope under a fixed key and nonce, and it opens to the subject" |

<!-- src: packages/core/src/encryption/seal-process-subject.ts:19-20, packages/core/src/encryption/seal-process-subject.ts:21-26, packages/core/src/encryption/seal-process-subject.test.ts:25, packages/core/src/encryption/seal-process-subject.test.ts:53 -->

## Steps

- **S1** The data key is asked for with `create: true`: the first job of a subject creates its key.
- **S2** An erased subject has no key and none is made.
- **S3** The instance key text is sealed as UTF-8 and padded to a multiple of 32 bytes.

<!-- src: packages/core/src/encryption/seal-process-subject.ts:19, packages/core/src/encryption/seal-process-subject.ts:20, packages/core/src/encryption/seal-process-subject.ts:21-26 -->

## Settings and limits

- Each plaintext is padded to a multiple of 32 bytes before it is sealed.

<!-- src: packages/core/src/keys/seal-kwe.ts:9-12, packages/core/src/keys/seal-kwe.ts:21-24 -->

## Where to go next

- [Open a process subject](open-a-process-subject.md): the read side of the job's subject.
- [Seal a process state](seal-a-process-state.md): the cached state of the instance.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
