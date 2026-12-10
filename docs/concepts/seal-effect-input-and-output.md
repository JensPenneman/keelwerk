# Seal effect input and output

<!-- page: template=flow-page/1 head=a1eff492 -->

When a decision requests an effect, its secret and personal members are sealed before the effect is stored, so no plain value is kept.

<!-- src: packages/core/src/effects/seal-effect-input.ts:25-89, packages/core/src/effects/seal-secret-members.ts:20-126, packages/core/src/effects/personal-member-sealer.ts:29-87 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Write rows, events and reactions](write-rows-events-and-reactions.md).

A secret member is a field declared secret; it is sealed under its own value key. A personal member belongs to a data subject and is sealed under that subject's key, so erasing the subject destroys it. The output of an effect is sealed on [Seal the output of an effect](seal-the-output-of-an-effect.md), the input of a job on [Seal the input of a job](seal-the-input-of-a-job.md).

## Diagram

```mermaid
flowchart TD
  START(["A decision requests an effect"])
  S1["Seal the secret members"]
  S2{"Secret references come from the effect module?"}
  S3{"Key behind each reference exists?"}
  S4{"Effect input declares fields?"}
  S5{"Each personal member names a data subject?"}
  S6{"Unit is a tenant unit?"}
  S7{"Subject found in the input?"}
  S8{"Subject's key still exists?"}
  S9{"Effect's data subject not erased?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.request_not_allowed 500"])
  E4(["E4: core.internal 500"])
  E5(["E5: core.validation 422"])
  E6(["E6: core.forbidden 403"])
  E7(["E7: core.forbidden 403"])
  E8(["E8: ok"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E8
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 -->|"no"| E6
  S8 -->|"yes"| S9
  S9 -->|"no"| E7
  S9 -->|"yes"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E8 ok
  class E1,E2,E3,E4,E5,E6,E7 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | A secret member holds a reference that the effect's module did not load. | 422 with an issue on the member: "Takes a plain secret or a reference its module loaded." | [sealed-effect-references.test.ts](../../packages/core/src/effects/sealed-effect-references.test.ts): "an input reference not loaded for the effect module is refused" |
| E2 | `core.validation` | A reference names a sealed value whose key is destroyed. | 422 with an issue on the member that says the secret the reference names is gone. | [sealed-effect-references.test.ts](../../packages/core/src/effects/sealed-effect-references.test.ts): "an input reference whose key is gone is refused" |
| E3 | `core.request_not_allowed` | A personal member of the input names no data subject. | 500 with the effect and the member in the message. | [sealed-effect-values.test.ts](../../packages/core/src/effects/sealed-effect-values.test.ts): "a personal member without a subject path is refused with core.request_not_allowed" |
| E4 | `core.internal` | A personal member is sealed in a unit outside a tenant. | 500: erasure cannot reach the member. | none |
| E5 | `core.validation` | The path of the data subject resolves to nothing in the input. | 422 with an issue on the member: "Needs the data subject". | [sealed-effect-values.test.ts](../../packages/core/src/effects/sealed-effect-values.test.ts): "an unresolvable subject is validation with the member path" |
| E6 | `core.forbidden` | The key of the member's data subject was destroyed. | 403: "The data subject was erased: personal values cannot be written." | [sealed-effect-values.test.ts](../../packages/core/src/effects/sealed-effect-values.test.ts): "an erased subject is forbidden" |
| E7 | `core.forbidden` | The data subject the effect itself declares was erased. | 403: "The data subject was erased: effects cannot be requested for it." | none |
| E8 | `ok` | Every member is sealed, or the input has no fields. | The sealed input, ready to store. Secrets are `kwv1` text and personal members are `$kwe` envelopes. | [sealed-effect-values.test.ts](../../packages/core/src/effects/sealed-effect-values.test.ts): "a personal input member is the $kwe envelope of golden vector G1"; "a secret member is sealed under its own value key and stored as text" |

<!-- src: packages/core/src/effects/seal-secret-members.ts:39-77, packages/core/src/effects/personal-member-sealer.ts:36-87, packages/core/src/effects/seal-effect-input.ts:63-100, packages/core/src/effects/sealed-effect-references.test.ts:79, packages/core/src/effects/sealed-effect-references.test.ts:115, packages/core/src/effects/sealed-effect-values.test.ts:94, packages/core/src/effects/sealed-effect-values.test.ts:129, packages/core/src/effects/sealed-effect-values.test.ts:208, packages/core/src/effects/sealed-effect-values.test.ts:215, packages/core/src/effects/sealed-effect-values.test.ts:231 -->

## Steps

- **S1** A non-empty secret string is sealed under a fresh value key, bound to the effect id and the member name. Lists and sets of secrets are sealed element by element. An empty string stays as it is.
- **S2** A reference to a secret is accepted only when the effect's own module loaded it, or when it is a configuration secret of that module.
- **S3** A reference to a sealed value is opened and sealed again for the effect, so every secret of an effect is bound to that effect.
- **S4** An input with no declared fields has no personal members.
- **S5** The personal members are those that carry a data subject path. A member with no value needs no subject.
- **S6** Erasure works by destroying a key held by a tenant, so a personal member outside a tenant is refused.
- **S7** The subject is read from the input by its path, through references when the path says so.
- **S8** The key of the subject is created when it does not exist. A destroyed key blocks the write. The effect is added to the subject's references.
- **S9** When the effect names a data subject of its own, an erasable one, the same key check runs once for it.

<!-- src: packages/core/src/effects/seal-secret-members.ts:27-89, packages/core/src/effects/personal-member-sealer.ts:36-87, packages/core/src/effects/seal-effect-input.ts:40-88 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/effects/seal-effect-input.ts:25-89 -->

## Where to go next

- [Seal the output of an effect](seal-the-output-of-an-effect.md): the answer of the executor.
- [Seal the input of a job](seal-the-input-of-a-job.md): the input of a queued command.
- [Open the input of an effect attempt](open-the-input-of-an-effect-attempt.md): how the executor gets the input back.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
