# Check a live filter

<!-- page: template=flow-page/1 head=a1eff492 -->

A subscriber's filter is refused for whatever a `query` of the same filter refuses, and then matches each changed row.

<!-- src: packages/core/src/invoker/live-filter-guard.ts:6-62 -->

Reached from: [Build the live view of a plan](build-the-live-view-of-a-plan.md).

## Diagram

```mermaid
flowchart TD
  START(["A live view gets a filter"])
  S1{"Filter names a field no client sees?"}
  S2{"Personal field answers the comparison?"}
  S3{"startsWith operand is text?"}
  S4{"Prefix is long enough?"}
  S5["Keep the filter to match rows"]
  E1(["E1: core.forbidden 403"])
  E2(["E2: core.personal_operator 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.personal_needle_short 422"])
  E5(["E5: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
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

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.forbidden` | The filter names a field that is hidden, sealed, a secret or a verifier. | 403: "A live filter may not name "<field>"." with an issue on `filter.<field>`: "The field is not available to a filter." | [create-live-kernel.test.ts](../../packages/core/src/invoker/create-live-kernel.test.ts): "a filter on a hidden field is forbidden" |
| E2 | `core.personal_operator` | A personal field's declared capabilities cannot answer the comparison. | 422: "<entity>.<field>: the personal field does not support <op> (<why>)." | [create-live-kernel-prepare.test.ts](../../packages/core/src/invoker/create-live-kernel-prepare.test.ts): "a live filter refuses what a query refuses: hidden fields, operators a personal field lacks, a short prefix" |
| E3 | `core.validation` | `startsWith` on a personal field gets an operand that is not text. | 422: "<entity>.<field>: startsWith takes text." | none |
| E4 | `core.personal_needle_short` | The normalised prefix of `startsWith` is shorter than the field's minimum. | 422 with an issue on the field: "At least <min> characters." | [create-live-kernel-prepare.test.ts](../../packages/core/src/invoker/create-live-kernel-prepare.test.ts): "a live filter refuses what a query refuses: hidden fields, operators a personal field lacks, a short prefix" |
| E5 | `ok` | The filter passes. | The guard stays with the view; `matches` tells whether a changed row fits the filter. | [create-live-kernel-prepare.test.ts](../../packages/core/src/invoker/create-live-kernel-prepare.test.ts): "a live filter on a personal field compares with the field's normaliser" |

<!-- src: packages/core/src/invoker/live-filter-guard.ts:36-60, packages/core/src/encryption/personal-operator-error.ts:5-17, packages/core/src/encryption/plan-encryption.ts:55-70, packages/core/src/invoker/create-live-kernel.test.ts:69, packages/core/src/invoker/create-live-kernel-prepare.test.ts:22, packages/core/src/invoker/create-live-kernel-prepare.test.ts:49 -->

## Steps

- **S1** Hidden, sealed, `secret` and `verifier` fields are never a filter's field.
- **S2** The encryption planner runs only for its refusals. A comparison a personal field's `queries` do not declare is refused; nothing falls back silently.
- **S3** `startsWith` on a personal field needs a text operand.
- **S4** The operand is normalised first; its length in code points must reach `params.prefix.min`.
- **S5** `matches` applies the personal fields' normalisers to the stored value and the operand alike. The key the planner is given derives no tag anyone sees.

<!-- src: packages/core/src/invoker/live-filter-guard.ts:28-61, packages/core/src/encryption/plan-encryption.ts:55-70, packages/core/src/invoker/create-live-kernel-prepare.test.ts:49 -->

## Settings and limits

- `params.prefix.min`: the minimum prefix length a personal field declares; `startsWith` needs at least that many characters.

<!-- src: packages/core/src/encryption/plan-encryption.ts:61-70 -->

## Where to go next

- [Build the live view of a plan](build-the-live-view-of-a-plan.md): where the guard runs.
- [Route a subscribe to a live plan](route-a-subscribe-to-a-live-plan.md): the subscribe that carries the filter.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
