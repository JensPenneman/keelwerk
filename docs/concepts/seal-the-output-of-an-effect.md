# Seal the output of an effect

<!-- page: template=flow-page/1 head=a1eff492 -->

The answer of an executor has its secret members sealed and its size checked before the effect stores it as its output.

<!-- src: packages/core/src/effects/seal-effect-output.ts:8-32, packages/core/src/executors/sealed-output-of.ts:8-26 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Seal effect input and output](seal-effect-input-and-output.md), [End an effect attempt](end-an-effect-attempt.md).

The output of an effect may hold secret members but no personal member. The size check runs in a nested unit that rolls back when the output is too large.

## Diagram

```mermaid
flowchart TD
  START(["An executor answered"])
  S1{"Output declares a personal field?"}
  S2{"Secret references come from the effect module?"}
  S3{"Key behind each reference exists?"}
  S4["Seal the secret members under output"]
  S5{"Sealed output within 64 KiB?"}
  E1(["E1: core.internal 500"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.effect_output_too_large 422"])
  E5(["E5: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"no"| E4
  S5 -->|"yes"| E5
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
| E1 | `core.internal` | The output shape of the effect declares a personal field. | 500: the output of the effect declares the personal field. The attempt fails. | [sealed-effect-values.test.ts](../../packages/core/src/effects/sealed-effect-values.test.ts): "an output with a personal field is internal" |
| E2 | `core.validation` | A secret member holds a reference that the effect's module did not load. | 422 with an issue on the member. The attempt fails. | [sealed-effect-references.test.ts](../../packages/core/src/effects/sealed-effect-references.test.ts): "an output reference not loaded for the effect module is refused" |
| E3 | `core.validation` | A reference names a sealed value whose key is destroyed. | 422 with an issue on the member. The attempt fails. | none |
| E4 | `core.effect_output_too_large` | The sealed output is over 65536 bytes of canonical JSON. | 422, kind `unsupported`: "The effect output is larger than 64 KiB". The nested unit rolls back. | none |
| E5 | `ok` | The output is sealed and within the limit. | The sealed output, stored on the effect row. Secrets are sealed under `output.<name>` and the digest covers the sealed form. | [sealed-effect-values.test.ts](../../packages/core/src/effects/sealed-effect-values.test.ts): "sealEffectOutput seals secret members under output.<name> and the digest covers the sealed form"; [sealed-effect-references.test.ts](../../packages/core/src/effects/sealed-effect-references.test.ts): "an output reference loaded for the effect module is sealed again under the output member" |

<!-- src: packages/core/src/effects/seal-effect-output.ts:14-32, packages/core/src/effects/seal-secret-members.ts:39-77, packages/core/src/executors/sealed-output-of.ts:8-26, packages/core/src/errors/core-error-codes.ts:130-134, packages/core/src/effects/sealed-effect-values.test.ts:261, packages/core/src/effects/sealed-effect-values.test.ts:299, packages/core/src/effects/sealed-effect-references.test.ts:160, packages/core/src/effects/sealed-effect-references.test.ts:171 -->

## Steps

- **S1** An output with a personal field is refused, because an output has no data subject whose erasure could reach it.
- **S2** The rule for references is the one of the input: the effect's module must have loaded the reference.
- **S3** A reference to a sealed value is opened and sealed again for the effect.
- **S4** Each secret member is sealed under a value key bound to the effect id and `output.<name>`. The output keys stay for the continuation.
- **S5** The size is the length of the canonical JSON of the sealed output.

<!-- src: packages/core/src/effects/seal-effect-output.ts:14-32, packages/core/src/executors/sealed-output-of.ts:8-26, packages/core/src/executors/settle-effect.ts:113-123 -->

## Settings and limits

- At most `65536` bytes of canonical JSON in the output of one effect.

<!-- src: packages/core/src/executors/sealed-output-of.ts:8 -->

## Where to go next

- [End an effect attempt](end-an-effect-attempt.md): what happens with the sealed output.
- [Seal effect input and output](seal-effect-input-and-output.md): the input of an effect.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
