# Seal a process event

<!-- page: template=flow-page/1 head=a1eff492 -->

An event appended to the stream of a process instance has each personal member sealed under the data key of the instance's subject.

<!-- src: packages/core/src/encryption/seal-process-event.ts:25-34 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Seal stream records](seal-stream-records.md).

The instance key of the process is the data subject: it must be the id of the subject, a lower-case UUID. A process that holds personal members declares `dataSubject: 'instanceKey'`.

<!-- src: packages/core/src/encryption/seal-process-event.ts:31-33 -->

## Diagram

```mermaid
flowchart TD
  START(["An event is appended to a process stream"])
  S1{"A member is personal and has a value?"}
  S2{"Instance key is a subject UUID?"}
  S3{"Data subject is still alive?"}
  S4["Seal the member under the data key"]
  S5["Record the reference to the stream"]
  E1(["E1: continues"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E4 neutral
  class E2,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | No member of the event is personal with a value. | No answer is sent here; the event data is returned unchanged and no reference is recorded. | [seal-process-event.test.ts](../../packages/core/src/encryption/seal-process-event.test.ts): "a personal list is sealed whole, an absent member is not, and a plain event is unchanged" |
| E2 | `core.validation` | A personal member has a value and the instance key is not a lower-case UUID. | 422: the member is personal and the instance key must be the id of that subject. | [seal-process-event.test.ts](../../packages/core/src/encryption/seal-process-event.test.ts): "a subject that is no UUID is a validation error" |
| E3 | `core.forbidden` | The subject has no data key because it is erased. | 403: "The data subject was erased: personal values cannot be written." | `packages/core/src/encryption/create-sealing-context.ts:26-31` |
| E4 | `continues` | Every personal member with a value is sealed and the reference is recorded. | No answer is sent here; the event data comes back with those members as envelopes. | [seal-process-event.test.ts](../../packages/core/src/encryption/seal-process-event.test.ts): "golden: a personal member is the same envelope under a fixed key and nonce"; [seal-process-event.test.ts](../../packages/core/src/encryption/seal-process-event.test.ts): "the sealed member opens under its own stream, event and member name only" |

<!-- src: packages/core/src/encryption/seal-process-event.ts:41-44, packages/core/src/encryption/seal-process-event.ts:64-65, packages/core/src/encryption/seal-process-event.ts:45-49, packages/core/src/encryption/create-sealing-context.ts:26-31, packages/core/src/encryption/seal-process-event.ts:50-63, packages/core/src/encryption/seal-process-event.test.ts:46, packages/core/src/encryption/seal-process-event.test.ts:63, packages/core/src/encryption/seal-process-event.test.ts:73, packages/core/src/encryption/seal-process-event.test.ts:79 -->

## Steps

- **S1** Each member of the event's declared shape is looked at. It counts when its field is personal, or holds personal list or set elements, and its value is neither `undefined` nor `null`.
- **S2** The check runs for the first such member. The subject is the instance key, not a field of the event.
- **S3** The data key of the subject is looked up or created once for the unit.
- **S4** The whole member is sealed as JSON text. The namespace, the stream id, the event id and the member name are bound into the envelope.
- **S5** The subject's reference to the process stream is recorded once, after the members, so an erasure finds the stream.

<!-- src: packages/core/src/encryption/seal-process-event.ts:41-44, packages/core/src/encryption/seal-process-event.ts:45-49, packages/core/src/encryption/create-sealing-context.ts:22-39, packages/core/src/encryption/seal-process-event.ts:50-63, packages/core/src/encryption/seal-process-event.ts:64 -->

## Settings and limits

- Each plaintext is padded to a multiple of 32 bytes before it is sealed.

<!-- src: packages/core/src/keys/seal-kwe.ts:9-12, packages/core/src/keys/seal-kwe.ts:21-24 -->

## Where to go next

- [Seal stream records](seal-stream-records.md): the same sealing for the records of a stream.
- [Seal a process state](seal-a-process-state.md): the folded state of an instance.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
