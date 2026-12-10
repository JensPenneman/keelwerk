# Diff two surfaces for a version change

<!-- page: template=flow-page/1 head=a1eff492 -->

A tool compares two surfaces of one app, the public interface at two points, and gets every difference sorted and marked breaking, dangerous, additive or neutral.

<!-- src: packages/core/src/api-versions/diff-surfaces.ts:230-256, packages/core/src/api-versions/classify-surface-change.ts:3-57 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Check and append the API version ledger](check-and-append-the-api-version-ledger.md).

## Diagram

```mermaid
flowchart TD
  START(["A tool compares two surfaces"])
  S1["Compare actions"]
  S2["Compare entities"]
  S3["Compare events"]
  S4["Compare error codes"]
  S5["Compare module versions"]
  S6["Classify each difference"]
  S7{"Any difference found?"}
  S8["Sort by ref, then kind"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 -->|"no"| E1
  S7 -->|"yes"| S8
  S8 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The two surfaces differ in nothing. | An empty list; the function raises no error. | [classify-surface-change.test.ts](../../packages/core/src/api-versions/classify-surface-change.test.ts): "identical surfaces differ in nothing" |
| E2 | `ok` | At least one difference exists. | A list of changes, each with `kind`, `class`, `ref` and `message`, sorted by `ref` then `kind`. | [diff-surfaces-fails-closed.test.ts](../../packages/core/src/api-versions/diff-surfaces-fails-closed.test.ts): "an input field removed is breaking, since the wire refuses unknown members"; [classify-surface-change.test.ts](../../packages/core/src/api-versions/classify-surface-change.test.ts): "an output field removed, made optional or added" |

<!-- src: packages/core/src/api-versions/diff-surfaces.ts:236-256, packages/core/src/api-versions/surface-change.ts:34-41, packages/core/src/api-versions/classify-surface-change.test.ts:47, packages/core/src/api-versions/diff-surfaces-fails-closed.test.ts:12, packages/core/src/api-versions/classify-surface-change.test.ts:59 -->

## Steps

- **S1** Per action in the base surface: removed, kind, execution mode, auth, scope, instance flag, mount, idempotence, input and output fields, declared errors. An action only in the head is added.
- **S2** Per entity: removed or added whole; in both, each field is compared, and a field on one side only is added or removed.
- **S3** Per event, keyed by entity and name: removed, added, or its data compared. Gaining data is an added output field, losing it a removed one.
- **S4** Per error code: removed, added, kind changed, retryable flag changed or data changed. The last two are neutral metadata.
- **S5** Per module id: a differing version, or a module on one side only, is a module change.
- **S6** Each difference gets its class from its kind in a `switch` over every kind with no default branch.
- **S7** The list is empty when the surfaces are equal.
- **S8** The list is sorted by `ref`, then by `kind`, in UTF-16 code-unit order.

Breaking kinds: `actionRemoved`, `actionKindChanged`, `executionLeftSync`, `errorKindChanged`, `authChanged`, `scopeChanged`, `instanceChanged`, `entityRemoved`, `eventRemoved`, `outputFieldRemoved`, `outputMadeOptional`, `outputTypeChanged`, `outputSchemaChanged`, `inputRequiredFieldAdded`, `inputFieldRemoved`, `inputMadeRequired`, `inputTypeChanged`, `inputTypeNarrowed`, `inputEnumValueRemoved`, `inputSchemaChanged`.

Dangerous kinds: `outputEnumValueAdded`, `outputUnionMemberAdded`, `declaredErrorAdded`. Neutral kinds: `declaredErrorRemoved`, `errorRemoved`, `outputEnumValueRemoved`, `moduleChanged`, `metadataChanged`.

Additive kinds: `actionAdded`, `executionChanged`, `errorAdded`, `entityAdded`, `eventAdded`, `outputFieldAdded`, `outputMadeRequired`, `inputOptionalFieldAdded`, `inputMadeOptional`, `inputTypeWidened`, `inputEnumValueAdded`.

The diff fails closed. A `json` or `foreign` field is compared whole, so any change is `outputSchemaChanged` or `inputSchemaChanged`, both breaking. Only union members added to an output schema are dangerous.

A field that turns write-only counts as a removed output field. A wide integer or a changed kind is a type change, and a narrowed bound is breaking on input. A scope widened to `invocation` is neutral metadata, since the old scope still works.

<!-- src: packages/core/src/api-versions/diff-surfaces.ts:31-116, packages/core/src/api-versions/diff-surfaces.ts:118-149, packages/core/src/api-versions/diff-surfaces.ts:151-173, packages/core/src/api-versions/diff-surfaces.ts:175-212, packages/core/src/api-versions/diff-surfaces.ts:214-228, packages/core/src/api-versions/diff-surfaces.ts:244-255, packages/core/src/api-versions/classify-surface-change.ts:11-57, packages/core/src/api-versions/diff-field-node.ts:151-153, packages/core/src/api-versions/diff-field-node.ts:204-239, packages/core/src/api-versions/diff-surfaces.ts:64-70 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/api-versions/diff-surfaces.ts:236-256 -->

## Where to go next

- [Check and append the API version ledger](check-and-append-the-api-version-ledger.md): the ledger that records each released surface.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
