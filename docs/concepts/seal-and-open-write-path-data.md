# Seal and open write-path data

<!-- page: template=flow-page/1 head=a1eff492 -->

A command opens its decision, seals the credentials of its drafts, the record of the decision and the secret members of its output, so storage holds no plaintext.

<!-- src: packages/core/src/write-path/open-decision.ts:66-182, packages/core/src/write-path/seal-drafts.ts:60-170, packages/core/src/write-path/seal-decision-parts.ts:23-47, packages/core/src/write-path/seal-command-output.ts:12-35 -->

Reached from: [Run a command](run-a-command.md), [Take the receipt of a command](take-the-receipt-of-a-command.md).

A secret or verifier value is a credential field. Sealing stores it under its own key as the text `kwv1.<key id>.<nonce>.<ciphertext>`. Opening reads it back.

## Diagram

```mermaid
flowchart TD
  START(["A command opens its decision"])
  S1["Open the decision, drive the handler"]
  S2{"Decide asks to perform an effect?"}
  S3{"Decide returned only drafts?"}
  S4{"Credential in a place that is not sealed?"}
  S5["Seal each credential under its own key"]
  S6{"Value is plain or the row's own reference?"}
  S7["Destroy keys of replaced or archived values"]
  S8["Seal answers, request and input of the record"]
  S9{"Data subject erased?"}
  S10["Seal the secret members of the output"]
  E1(["E1: core.effect_in_unit 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.forbidden 403"])
  E5(["E5: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 --> S6
  S6 -->|"no"| E3
  S6 -->|"yes"| S7
  S7 --> S8
  S8 --> S9
  S9 -->|"yes"| E4
  S9 -->|"no"| S10
  S10 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.effect_in_unit` | `decide` asks to perform an effect while the unit is open. | 500: "An inline effect was requested inside the command unit; it runs after the commit." | [run-command-edges.test.ts](../../packages/testing/test/kernel/run-command-edges.test.ts): "a perform request yielded in decide is internal core.effect_in_unit" |
| E2 | `core.internal` | `decide` returns something that is not a draft or a stream append among its events. | 500; the public audience gets "Internal server error." | none |
| E3 | `core.validation` | A credential sits in an event payload or a list, is empty, is a reference of another row, or is no plain value. | 422 with an issue on the field's path. | [seal-drafts.test.ts](../../packages/core/src/write-path/seal-drafts.test.ts): "refuses a reference from another row, on update and on create"; [seal-drafts.test.ts](../../packages/core/src/write-path/seal-drafts.test.ts): "refuses a list of secrets and a secret in an event payload" |
| E4 | `core.forbidden` | A person in a tenant made the decision read the request, and the person's data subject is erased. | 403: "The data subject was erased: the request a decision read cannot be recorded." | [record-request-info.test.ts](../../packages/core/src/write-path/record-request-info.test.ts): "a user principal whose subject was shredded first is refused with forbidden" |
| E5 | `continues` | Every credential, record member and output member is sealed. | No answer is sent. The unit writes the rows and events with sealed values. | [credential-sealing.test.ts](../../packages/testing/test/kernel/credential-sealing.test.ts): "secret and verifier values are sealed in state and events, a replaced value loses its key"; [seal-command-output.test.ts](../../packages/core/src/write-path/seal-command-output.test.ts): "a secret member is sealed under outcome.<name> and opened for the replay" |

<!-- src: packages/core/src/write-path/refuse-effect-in-unit.ts:4-14, packages/core/src/write-path/open-decision.ts:112-124, packages/core/src/write-path/normalize-decision.ts:41-56, packages/core/src/write-path/seal-drafts.ts:35-40, packages/core/src/write-path/seal-drafts.ts:67-98, packages/core/src/write-path/seal-drafts.ts:126-157, packages/core/src/write-path/record-request-info.ts:30-44, packages/testing/test/kernel/run-command-edges.test.ts:45, packages/core/src/write-path/seal-drafts.test.ts:70, packages/core/src/write-path/seal-drafts.test.ts:91, packages/core/src/write-path/record-request-info.test.ts:67, packages/testing/test/kernel/credential-sealing.test.ts:21, packages/core/src/write-path/seal-command-output.test.ts:60 -->

## Steps

- **S1** `openDecision` builds the contexts and the request answerer for one decision, and records its reads, answers and flags. `prepare` and `decide` share it; only the form differs.
- **S2** In the `decide` form a `perform` request is refused. In the `prepare` form each top-level request is answered in a read-only unit of its own.
- **S3** `normalizeDecision` accepts a list of drafts, or an object with `events`, `effects` and `result`, or nothing. Stream appends apply after the entity drafts.
- **S4** An event payload that holds a credential, and an entity field that holds one at a position the kernel does not seal, are refused and never stored in plaintext.
- **S5** Each value of a secret or verifier field is sealed under a fresh value key, with the entity, row id and field as associated data. The draft then carries the sealed text.
- **S6** A plain string is a value to seal; an empty one is refused. A reference of the row's own current value is kept, and any other reference is refused.
- **S7** The key of a replaced or cleared value, and of every credential value of an archived row, is destroyed in the same unit.
- **S8** `sealDecisionParts` seals the issued verifiers of the answers, the request members the handler read, and the input when the action traces it `sealed`.
- **S9** For a person in a tenant the request record is sealed under the subject's data key, so erasing the subject makes it unreadable. Other principals seal under a value key.
- **S10** `sealCommandOutput` seals the secret members of a `value` outcome under `outcome.<member>`; a `SecretRef` member stays a reference. Members shown once stay out of the receipt.

<!-- src: packages/core/src/write-path/open-decision.ts:66-182, packages/core/src/write-path/refuse-effect-in-unit.ts:4-14, packages/core/src/write-path/normalize-decision.ts:41-56, packages/core/src/write-path/seal-drafts.ts:67-98, packages/core/src/write-path/seal-drafts.ts:126-170, packages/core/src/write-path/seal-drafts.ts:99-125, packages/core/src/write-path/seal-decision-parts.ts:23-47, packages/core/src/write-path/record-request-info.ts:19-65, packages/core/src/write-path/seal-command-output.ts:12-35, packages/core/src/write-path/command-output.ts:63-70, packages/core/src/write-path/without-shown-once.ts:4-16 -->

## Settings and limits

- A sealed text has the form `kwv1.<key id>.<nonce>.<ciphertext>`; each credential value has a value key of its own.
- A list or set of secrets, and a secret in an event payload, are refused, not sealed.

<!-- src: packages/core/src/write-path/seal-drafts.ts:50-59, packages/core/src/write-path/seal-drafts.ts:67-98 -->

## Where to go next

- [Open sealed output and input](open-sealed-output-and-input.md): the opening of these values for a replay or a job.
- [Check and stage written items](check-and-stage-written-items.md): the events that carry the sealed values.
- [Run a command](run-a-command.md): the runner around the unit.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
