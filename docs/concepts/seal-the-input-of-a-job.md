# Seal the input of a job

<!-- page: template=flow-page/1 head=a1eff492 -->

When keelwerk queues a command as a job, its secret and personal members are sealed before the job row is stored.

<!-- src: packages/core/src/effects/seal-job-input.ts:8-24, packages/core/src/effects/generated-job-refusal.ts:31-82, packages/core/src/effects/seal-personal-members.ts:20-43 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Seal effect input and output](seal-effect-input-and-output.md), [Run an invoke effect](run-an-invoke-effect.md).

A job is work queued to run later. A decision that invokes or enqueues a command, a timer, a schedule tick and the continuation of an effect all queue a command job this way.

## Diagram

```mermaid
flowchart TD
  START(["A command job is queued"])
  S1{"Generated write holds a sealed member?"}
  S2["Seal the secret members, keep references"]
  S3{"Each personal member names a data subject?"}
  S4{"Unit is a tenant unit?"}
  S5{"Subject found in the input?"}
  S6{"Subject's key still exists?"}
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: core.internal 500"])
  E4(["E4: core.validation 422"])
  E5(["E5: core.forbidden 403"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6 ok
  class E1,E2,E3,E4,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The job is a generated create whose input holds a verifier, a generated update or set whose record holds a credential (secret or verifier) or a personal member, or a module's `config.set`. | 500: the input would store the member unsealed; write such a value in the decision that has it. A `config.set` never runs as a job. | [seal-job-input.test.ts](../../packages/core/src/effects/seal-job-input.test.ts): "an enqueue of a generated update whose patch names a secret is refused"; "an enqueue of a generated create with a verifier is refused" |
| E2 | `core.request_not_allowed` | A personal member of the command input names no data subject. | 500 with the action and the member in the message. | none |
| E3 | `core.internal` | A personal member is sealed in a unit outside a tenant. | 500: erasure cannot reach the member. Nothing is sealed. | [seal-personal-members.test.ts](../../packages/core/src/effects/seal-personal-members.test.ts): "outside a tenant unit a personal member is an internal error, and nothing is sealed" |
| E4 | `core.validation` | The path of the data subject resolves to nothing in the input. | 422 with an issue on the member. | [seal-personal-members.test.ts](../../packages/core/src/effects/seal-personal-members.test.ts): "a path that resolves to nothing is a validation error" |
| E5 | `core.forbidden` | The key of the data subject is destroyed. | 403: "The data subject was erased: personal values cannot be written." | [seal-personal-members.test.ts](../../packages/core/src/effects/seal-personal-members.test.ts): "a destroyed key does not seal (forbidden) and opens as PersonalKeyDestroyed, code core.key_destroyed" |
| E6 | `ok` | Every member is sealed, or the input has none to seal. | The sealed input for the job row. Another command id does not open it. | [seal-job-input.test.ts](../../packages/core/src/effects/seal-job-input.test.ts): "a fixed scope key, command id, member and nonce give this exact stored input"; "the same binding opens it, another command id does not" |

<!-- src: packages/core/src/effects/generated-job-refusal.ts:31-82, packages/core/src/effects/personal-member-sealer.ts:36-87, packages/core/src/effects/seal-personal-members.ts:20-43, packages/core/src/effects/seal-job-input.test.ts:61, packages/core/src/effects/seal-job-input.test.ts:73, packages/core/src/effects/seal-job-input.test.ts:139, packages/core/src/effects/seal-job-input.test.ts:175, packages/core/src/effects/seal-job-input.test.ts:195, packages/core/src/effects/seal-personal-members.test.ts:152, packages/core/src/effects/seal-personal-members.test.ts:166, packages/core/src/effects/seal-personal-members.test.ts:189 -->

## Steps

- **S1** A generated write is a create, update or set that keelwerk adds to an entity. Its job would store a credential or personal member as plain text, so it is refused before anything is sealed.
- **S2** A non-empty secret string is sealed under a value key bound to the job's command id. A reference stays a reference `{ ref }`, and the job never opens it.
- **S3** A member is personal when its field says so. Its data subject comes from the field's path, or from the field's own subject.
- **S4** Erasure works by destroying a key held by a tenant, so a personal member outside a tenant is refused.
- **S5** The subject is read from the input by its path, through references when the path says so.
- **S6** The key of the subject is created when it does not exist. The sealed member is bound to the namespace, the command id and the member name.

<!-- src: packages/core/src/effects/seal-job-input.ts:8-24, packages/core/src/effects/seal-personal-members.ts:37-41, packages/core/src/effects/personal-member-sealer.ts:36-87 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/effects/seal-job-input.ts:8-24 -->

## Where to go next

- [Seal effect input and output](seal-effect-input-and-output.md): the sealing of an effect's input.
- [Run an invoke effect](run-an-invoke-effect.md): a decision that queues a command.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
