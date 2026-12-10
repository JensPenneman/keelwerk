# Seal stream records

<!-- page: template=flow-page/1 head=a1eff492 -->

Records appended to a stream have each personal member sealed under the data key of its subject, so storage holds no plain value.

<!-- src: packages/core/src/encryption/seal-stream-records.ts:27-37 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Open stored records](open-stored-records.md).

A sealed member is the envelope `{ "$kwe": 2, "k", "n", "c" }`: the key id, a nonce and the ciphertext. The namespace, the stream, the key of the records and the member name are bound into it, so it opens in that place only.

<!-- src: packages/core/src/encryption/seal-stream-records.ts:27-36, packages/core/src/encryption/seal-stream-records.ts:78-88 -->

## Diagram

```mermaid
flowchart TD
  START(["Records are appended to a stream"])
  S1{"Stream declares personal members?"}
  S2{"A record holds one with a value?"}
  S3["Read the keyed row"]
  S4{"Subject value is an id?"}
  S5{"Every member has its subject?"}
  S6{"Data subject is still alive?"}
  S7["Seal each member under its data key"]
  S8["Record one reference per subject"]
  E1(["E1: continues"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.forbidden 403"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 --> S8
  S8 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E5 neutral
  class E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The stream declares no personal member, or no record holds one with a value. | No answer is sent here; the records are returned as they are. | `packages/core/src/encryption/seal-stream-records.ts:43`, `packages/core/src/encryption/seal-stream-records.ts:49` |
| E2 | `core.internal` | The data subject path leads to a value that is not text. | 500 with code `core.internal`: the data subject "<path>" is not an id. | `packages/core/src/encryption/subject-id-of.ts:27-29` |
| E3 | `core.validation` | A personal member has no subject: the keyed row is missing or its subject field is empty. | 422 with an issue on the member: "Needs the data subject" and its path. | `packages/core/src/encryption/seal-stream-records.ts:58-63` |
| E4 | `core.forbidden` | The subject has no data key because it is erased. | 403: "The data subject was erased: personal values cannot be written." | `packages/core/src/encryption/create-sealing-context.ts:26-31` |
| E5 | `continues` | Every member is sealed and the references are recorded. | No answer is sent here; the records come back with each present personal member as an envelope. | [seal-stream-records.test.ts](../../packages/core/src/encryption/seal-stream-records.test.ts): "golden: one personal member is the same envelope under a fixed key and nonce"; [seal-stream-records.test.ts](../../packages/core/src/encryption/seal-stream-records.test.ts): "a personal list element seals the whole member under the element subject" |

<!-- src: packages/core/src/encryption/seal-stream-records.ts:43, packages/core/src/encryption/seal-stream-records.ts:49, packages/core/src/encryption/subject-id-of.ts:27-29, packages/core/src/encryption/seal-stream-records.ts:58-63, packages/core/src/encryption/create-sealing-context.ts:26-31, packages/core/src/encryption/seal-stream-records.ts:92-95, packages/core/src/encryption/seal-stream-records.test.ts:66, packages/core/src/encryption/seal-stream-records.test.ts:86 -->

## Steps

- **S1** `streamPersonalMembers` lists the members whose field is `.personal()`, or holds personal list or set elements. Each has a subject path: its `subject`, else the keyed entity's data subject, else `id`.
- **S2** A member counts when at least one record holds it with a value that is neither `undefined` nor `null`.
- **S3** The keyed row is read by its key, archived rows included, from the entity the stream's key references.
- **S4** The subject is read from the row at the member's path. A dotted path follows required references to the row that holds it.
- **S5** A member whose subject is missing is refused before any member is sealed.
- **S6** The data key of the subject is looked up or created once for the unit.
- **S7** The whole member is sealed as JSON text, padded to a multiple of 32 bytes. A list or set member is sealed whole, under its element's subject.
- **S8** The key of each subject is recorded once as a reference to the keyed row's stream, so an erasure finds the records.

<!-- src: packages/core/src/registry/stream-personal-members.ts:15-26, packages/core/src/encryption/seal-stream-records.ts:44-49, packages/core/src/encryption/seal-stream-records.ts:50-53, packages/core/src/encryption/subject-id-of.ts:15-43, packages/core/src/encryption/seal-stream-records.ts:54-65, packages/core/src/encryption/create-sealing-context.ts:22-39, packages/core/src/encryption/seal-stream-records.ts:66-91, packages/core/src/encryption/seal-stream-records.ts:92-94 -->

## Settings and limits

- Each plaintext is padded to a multiple of 32 bytes before it is sealed.

<!-- src: packages/core/src/keys/seal-kwe.ts:9-12, packages/core/src/keys/seal-kwe.ts:21-24 -->

## Where to go next

- [Open stored records](open-stored-records.md): the read side of the same members.
- [Seal a process event](seal-a-process-event.md): the same sealing for a process stream.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
