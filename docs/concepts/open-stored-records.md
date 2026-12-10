# Open stored records

<!-- page: template=flow-page/1 head=a1eff492 -->

Stored records of a stream come back with the members the stream declares personal opened.

<!-- src: packages/core/src/encryption/open-stored-records.ts:6-13, packages/core/src/encryption/open-stream-records.ts:17-52 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Open sealed rows and events](open-sealed-rows-and-events.md).

## Diagram

```mermaid
flowchart TD
  START(["Records of a stream are read"])
  S1{"Unit has a sealer?"}
  S2{"Record data is a plain object?"}
  S3{"Member is declared personal and sealed?"}
  S4{"Envelope opens in its place?"}
  E1(["E1: continues"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4,E5 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The unit has no sealer. | No answer is sent here; the records are returned as stored. | `packages/core/src/encryption/open-stored-records.ts:11-12` |
| E2 | `continues` | The data of a record is not a plain object. | No answer is sent here; that record is returned as stored. | `packages/core/src/encryption/open-stream-records.ts:30-33` |
| E3 | `continues` | The member is not declared personal, or is not a sealed envelope. | No answer is sent here; the member is returned as stored, even when it looks like an envelope. | [seal-stream-records.test.ts](../../packages/core/src/encryption/seal-stream-records.test.ts): "a member that is not declared personal is returned as stored, even shaped like an envelope" |
| E4 | `continues` | The envelope opens with its key, stream, key of the record and member name. | No answer is sent here; the member holds the plain value. | [seal-stream-records.test.ts](../../packages/core/src/encryption/seal-stream-records.test.ts): "a sealed member opens only under its own key, stream and member name" |
| E5 | `continues` | The key is destroyed, or the value was moved to another key or member. | No answer is sent here; the member is left out of the record. | [seal-stream-records.test.ts](../../packages/core/src/encryption/seal-stream-records.test.ts): "a sealed member opens only under its own key, stream and member name" |

<!-- src: packages/core/src/encryption/open-stored-records.ts:11-12, packages/core/src/encryption/open-stream-records.ts:29-33, packages/core/src/encryption/open-stream-records.ts:35-38, packages/core/src/encryption/open-stream-records.ts:40-47, packages/core/src/encryption/seal-stream-records.test.ts:106, packages/core/src/encryption/seal-stream-records.test.ts:129 -->

## Steps

- **S1** `openStoredRecords` reads the sealer from the unit.
- **S2** A record whose `data` is no plain object, such as a list or `null`, passes unchanged.
- **S3** Only members listed in `personal` (from `streamPersonalMembers`) are looked at, and only when they are `$kwe` envelopes.
- **S4** The binding is the namespace, the stream, the key of the records and the member name.

<!-- src: packages/core/src/encryption/open-stored-records.ts:11-12, packages/core/src/encryption/open-stream-records.ts:26-47 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/encryption/open-stream-records.ts:22-52 -->

## Where to go next

- [Open stored events](open-stored-events.md): the same opening for events.
- [Seal stream records](seal-stream-records.md): the write side of the same members.
- [Open sealed rows and events](open-sealed-rows-and-events.md): rows, events and records together.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
