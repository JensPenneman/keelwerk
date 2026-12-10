# Seal a process state

<!-- page: template=flow-page/1 head=a1eff492 -->

The folded state of a process instance that has a data subject is cached sealed under the subject's key.

<!-- src: packages/core/src/encryption/seal-process-state.ts:9-15 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Seal a process event](seal-a-process-event.md), [Refresh the process state cache](refresh-the-process-state-cache.md).

The envelope is bound to the namespace, the stream of the instance, the event at the cached version and the field name `$state`. A cache copied to another instance, or kept past a newer event, does not open.

<!-- src: packages/core/src/encryption/process-state-binding.ts:5-19 -->

## Diagram

```mermaid
flowchart TD
  START(["A process state is cached"])
  S1{"Subject has a data key?"}
  S2["Seal the state text under the key"]
  E1(["E1: continues"])
  E2(["E2: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The subject has no data key because it is erased. | No answer is sent here; the function answers `null` and no key is created. | [seal-process-state.test.ts](../../packages/core/src/encryption/seal-process-state.test.ts): "a shredded key opens nothing, and sealing for an erased subject answers null" |
| E2 | `continues` | The subject has a key. | No answer is sent here; the function answers the envelope; the cache holds no plain value. | [seal-process-state.test.ts](../../packages/core/src/encryption/seal-process-state.test.ts): "golden: the same envelope under a fixed key and nonce, and it opens to the state" |

<!-- src: packages/core/src/encryption/seal-process-state.ts:20-21, packages/core/src/encryption/seal-process-state.ts:22-27, packages/core/src/encryption/seal-process-state.test.ts:35, packages/core/src/encryption/seal-process-state.test.ts:73 -->

## Steps

- **S1** The data key is asked for with `create: false`: a cache never creates the key of a subject.
- **S2** The state's JSON text, as UTF-8, is sealed and padded to a multiple of 32 bytes.

<!-- src: packages/core/src/encryption/seal-process-state.ts:20, packages/core/src/encryption/seal-process-state.ts:22-27 -->

## Settings and limits

- Each plaintext is padded to a multiple of 32 bytes before it is sealed.

<!-- src: packages/core/src/keys/seal-kwe.ts:9-12, packages/core/src/keys/seal-kwe.ts:21-24 -->

## Where to go next

- [Open a process state](open-a-process-state.md): the read side of the cache.
- [Seal a process event](seal-a-process-event.md): the events the state is folded from.
- [Seal a process subject](seal-a-process-subject.md): the subject of a process job.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
