# Take the next serial

<!-- page: template=flow-page/1 head=a1eff492 -->

A unit takes the next value or values of a serial field in a partition from the in-memory counters; a rolled-back unit gives them back.

<!-- src: packages/data/src/memory/memory-serial-store.ts:11-32 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Append stream records](append-stream-records.md), [Run a memory unit](run-a-memory-unit.md).

## Diagram

```mermaid
flowchart TD
  START(["A unit takes serial values"])
  S1{"Unit is writable?"}
  S2{"Unit reaches the entity?"}
  S3{"Field is a serial?"}
  S4{"Count is 1 or more?"}
  S5["Advance the counter"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.malformed_request 400"])
  E4(["E4: core.malformed_request 400"])
  E5(["E5: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result                   | When                                                                          | The caller receives                                                                                                                | Proved by                                                                                                                                                                                                                                                    |
| --- | ------------------------ | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.internal`          | The unit is read-only, or already ended.                                      | 500, a `KeelwerkError` of kind `internal`: "a read-only unit cannot write".                                                        | [memory-serial-store.test.ts](../../test/memory-serial-store.test.ts): "a field that is not a serial, or a count below one, is refused; read-only units cannot allocate"                                                                                     |
| E2  | `core.forbidden`         | The unit has namespace scope, or its scope level is not the entity's tenancy. | 403, a `KeelwerkError` of kind `forbidden`: "a namespace-scope unit reaches no scoped data", or the scope cannot reach the entity. | `packages/data/src/memory/memory-unit-context.ts:80-101`                                                                                                                                                                                                     |
| E3  | `core.malformed_request` | The field is not a serial field of the entity.                                | 400, a `KeelwerkError` of kind `validation`: the entity and field "is not a serial field".                                         | [memory-serial-store.test.ts](../../test/memory-serial-store.test.ts): "a field that is not a serial, or a count below one, is refused; read-only units cannot allocate"                                                                                     |
| E4  | `core.malformed_request` | The count is not a whole number of 1 or more.                                 | 400, a `KeelwerkError` of kind `validation`: "count must be a positive integer".                                                   | [memory-serial-store.test.ts](../../test/memory-serial-store.test.ts): "a field that is not a serial, or a count below one, is refused; read-only units cannot allocate"                                                                                     |
| E5  | `ok`                     | The counter advances.                                                         | The first value taken, a `bigint`; a new counter starts at `1n` and rises by the count taken.                                      | [memory-serial-store.test.ts](../../test/memory-serial-store.test.ts): "values start at 1 and rise by the count taken, per partition"; [memory-serial-store.test.ts](../../test/memory-serial-store.test.ts): "a savepoint that fails gives its values back" |

<!-- src: packages/data/src/memory/memory-serial-store.ts:13-29, packages/data/src/memory/memory-unit-context.ts:80-113, packages/data/test/memory-serial-store.test.ts:14, packages/data/test/memory-serial-store.test.ts:39, packages/data/test/memory-serial-store.test.ts:61 -->

## Steps

- **S1** `writable` also refuses a unit whose transaction has ended.
- **S2** `reach` needs a scope id and, for an entity that is not an invocation entity, a unit of the entity's tenancy level.
- **S3** The field must have the kind `serial`.
- **S4** `count` is 1 when not given.
- **S5** One counter exists per entity, field and partition of the unit's scope. The partition values form the key; an integer and a bigint of the same value are the same partition. A rolled-back unit or savepoint restores the counter.

<!-- src: packages/data/src/memory/memory-serial-store.ts:13-29, packages/data/src/memory/memory-unit-context.ts:80-113 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/memory/memory-serial-store.ts:13-29, packages/data/src/memory/memory-unit-context.ts:80-113 -->

## Where to go next

- [Run a memory unit](run-a-memory-unit.md): the unit whose counters this changes.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
