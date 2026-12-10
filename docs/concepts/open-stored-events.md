# Open stored events

<!-- page: template=flow-page/1 head=a1eff492 -->

Stored events come back with their personal values opened, as readers or as history shows them.

<!-- src: packages/core/src/encryption/open-stored-events.ts:5-14, packages/core/src/encryption/open-personal-values.ts:16-73 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Open sealed rows and events](open-sealed-rows-and-events.md).

## Diagram

```mermaid
flowchart TD
  START(["Events are read on a unit"])
  S1{"Unit has a sealer?"}
  S2{"Sealed value opens in its place?"}
  S3{"Mode is history?"}
  E1(["E1: continues"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4 neutral
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The unit has no sealer. | No answer is sent here; the events are returned as stored. | none |
| E2 | `continues` | The value opens under its key, stream, event and member name. | No answer is sent here; the event holds the plain value in `data` and `before`. | [seal-process-event.test.ts](../../packages/core/src/encryption/seal-process-event.test.ts): "the sealed member opens under its own stream, event and member name only" |
| E3 | `continues` | The value does not open and the mode is `history`. | No answer is sent here; the value reads `{ redacted: true }`. | none |
| E4 | `continues` | The value does not open and the mode is `read`. | No answer is sent here; the value is left out and reads as absent. | [seal-process-event.test.ts](../../packages/core/src/encryption/seal-process-event.test.ts): "a shredded subject key leaves the member absent from the stream as a reader sees it" |

<!-- src: packages/core/src/encryption/open-stored-events.ts:11-13, packages/core/src/encryption/open-personal-values.ts:16-51, packages/core/src/encryption/seal-process-event.test.ts:79, packages/core/src/encryption/seal-process-event.test.ts:96 -->

## Steps

- **S1** `personalSealerOf` reads the sealer from the unit; a plain unit has none.
- **S2** An envelope inside `data` or `before`, however deep in objects and lists, is opened with its key and with the stream id, event id and member name it was sealed for.
- **S3** The mode `history` shows `{ redacted: true }` for a value that stays sealed. The mode `read` drops the value; inside a list the element is removed.

<!-- src: packages/core/src/encryption/personal-sealer-of.ts:6-9, packages/core/src/encryption/open-personal-values.ts:16-51, packages/core/src/encryption/open-personal-values.ts:10-14 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/encryption/open-stored-events.ts:6-14 -->

## Where to go next

- [Open stored records](open-stored-records.md): the same opening for stream records.
- [Open sealed rows and events](open-sealed-rows-and-events.md): rows, events and records together.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
