# Reach an erasure

<!-- page: template=flow-page/1 head=a1eff492 -->

Before the subject's keys are destroyed, an erasure requests the erasure of pending rows that name the subject's addresses and forgets their rate buckets.

<!-- src: packages/core/src/subjects/reach-erasure.ts:14-28 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Erase a subject](erase-a-subject.md).

The step runs while the keys that open the addresses are still there. It writes no personal value and no address: each request carries the id of the row only.

<!-- src: packages/core/src/subjects/reach-erasure.ts:14-27 -->

## Diagram

```mermaid
flowchart TD
  START(["An erasure reaches its reach step"])
  S1{"A module fills core.erasureReach?"}
  S2{"A key of the subject is shredded?"}
  S3{"Every fill is an erasure reach?"}
  S4["Ask for addresses, rows and buckets"]
  S5{"Any row or bucket is named?"}
  S6{"The served app exists?"}
  S7["Request the erasure of each row"]
  S8["Forget the named buckets"]
  E1(["E1: nothing to do"])
  E2(["E2: nothing to do"])
  E3(["E3: core.internal 500"])
  E4(["E4: nothing to do"])
  E5(["E5: core.internal 500"])
  E6(["E6: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> S8
  S8 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E4,E6 neutral
  class E3,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `nothing to do` | No module fills `core.erasureReach`. | No HTTP answer. No unit is opened and nothing is written. | [reach-erasure.test.ts](../../packages/core/src/subjects/reach-erasure.test.ts): "with no filler the step opens no unit" |
| E2 | `nothing to do` | A key of the subject is shredded already, so the step committed before. | No HTTP answer. One read-only unit reads the shredded keys; nothing is written. | [reach-erasure.test.ts](../../packages/core/src/subjects/reach-erasure.test.ts): "once a key of the subject is shredded the step committed before: it reads that and stops" |
| E3 | `core.internal` | A fill of `core.erasureReach` is not an erasure reach. | No HTTP answer. The step fails with `core.internal`: the fill of the module "is not an erasure reach". | `packages/core/src/subjects/ask-reaches.ts:55-62` |
| E4 | `nothing to do` | The fillers name no row and no bucket. | No HTTP answer. Nothing is written. | `packages/core/src/subjects/reach-erasure.ts:53` |
| E5 | `core.internal` | The app the erasure was served by is not among the served apps. | No HTTP answer. The step fails with `core.internal`: "The served app of the erasure is missing." | `packages/core/src/subjects/reach-erasure.ts:54-55` |
| E6 | `done` | Every requested row is requested and the buckets are forgotten, in one writing unit. | No HTTP answer. A row whose request exists already, or that is gone, counts as done. | `packages/core/src/subjects/reach-erasure.ts:59-81` |

<!-- src: packages/core/src/subjects/reach-erasure.ts:30-31, packages/core/src/subjects/reach-erasure.ts:33-39, packages/core/src/subjects/ask-reaches.ts:55-62, packages/core/src/subjects/reach-erasure.ts:53, packages/core/src/subjects/reach-erasure.ts:54-55, packages/core/src/subjects/reach-erasure.ts:59-81, packages/core/src/subjects/reach-erasure.test.ts:40, packages/core/src/subjects/reach-erasure.test.ts:46 -->

## Steps

- **S1** The fills of `core.erasureReach` are read from the registry. Each fill is a reach with the optional parts `addressesOf`, `heldByOthers`, `heldBy` and `bucketsOf`.
- **S2** A read-only unit asks whether the subject has shredded keys.
- **S3** The fills run in a read-only unit with the authority of their own module. Archived rows are visible.
- **S4** `addressesOf` gives the candidate addresses under every spelling of the subject. `heldByOthers` drops those a living subject other than the person holds. `heldBy` names the pending rows, `bucketsOf` the buckets.
- **S5** Rows and buckets are counted together.
- **S6** The app is looked up by the app id of the erasure's namespace.
- **S7** Each row is requested as the module's own request, under a command id made from the erasure's identity and the row, with the erasure's command id as cause.
- **S8** The bucket names are forgotten in the same unit, so no bucket dates the subject's last request.

<!-- src: packages/core/src/subjects/reach-erasure.ts:30, packages/core/src/subjects/reach-erasure.ts:33-39, packages/core/src/subjects/ask-reaches.ts:20-68, packages/core/src/subjects/person-addresses.ts:11-37, packages/core/src/subjects/reach-erasure.ts:40-52, packages/core/src/subjects/reach-erasure.ts:53, packages/core/src/subjects/reach-erasure.ts:54-55, packages/core/src/subjects/reach-erasure.ts:59-79, packages/core/src/subjects/reach-erasure.ts:80 -->

## Settings and limits

- No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/subjects/reach-erasure.ts:28-82 -->

## Where to go next

- [Erase a subject](erase-a-subject.md): every step of an erasure.
- [Shred the keys of a subject](shred-the-keys-of-a-subject.md): the step that follows.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
