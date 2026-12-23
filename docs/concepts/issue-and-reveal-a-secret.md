# Issue and reveal a secret

<!-- page: template=flow-page/1 head=1c56deda -->

A decision issues a secret token that appears once, and a handler opens a stored secret for its own module with a stated reason.

<!-- src: packages/core/src/interpreter/answer-secret.ts:14-75, packages/core/src/interpreter/answer-secret.ts:110-126 -->

Reached from: [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md).

A request of kind `secret` has an operation: `issue`, `reveal` or `verify`. This page shows `issue` and `reveal`; `verify` is on [Verify a secret token](verify-a-secret-token.md).

## Diagram

```mermaid
flowchart TD
  START(["A handler yields a secret request"])
  S1{"Operation is issue?"}
  S2{"Part is a decision?"}
  S3{"Options are prefix and optional bytes?"}
  S4["Issue the secret and record its public id"]
  S5{"Reference belongs to the asking module?"}
  S6{"Reason is not blank?"}
  S7["Reveal the secret and log the reason"]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: continues"])
  E4(["E4: core.request_not_allowed 500"])
  E5(["E5: core.request_not_allowed 500"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S5
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> E3
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E6 neutral
  class E1,E2,E4,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | `issue` is asked in a form other than `decide`. | 500: "a" form "may not request issued secrets". | [run-read-refusals.test.ts](../../packages/testing/test/kernel/run-read-refusals.test.ts): "%s fails with core.request_not_allowed" |
| E2 | `core.request_not_allowed` | The options have no string `prefix`, or `bytes` is given and is no number. | 500: "it takes { prefix, bytes? }". | none |
| E3 | `continues` | The options are valid. | No answer is sent here; the answer is the issued secret with its token. The decision record keeps the public id and the verifier, never the token. | none |
| E4 | `core.request_not_allowed` | The `reveal` target is not a reference that the asking module was given, or is a configuration secret of another module, backend or tenant. | 500: "it takes a secret reference of the requesting module". | [answer-secret.test.ts](../../packages/core/src/interpreter/answer-secret.test.ts): "a plain string, a forged object and another module's reference are refused"; [answer-secret.test.ts](../../packages/core/src/interpreter/answer-secret.test.ts): "a tenant's configuration secret is refused in another tenant of the same backend" |
| E5 | `core.request_not_allowed` | The reason of `reveal` is no string, or is blank. | 500: "it needs the reason for the reveal". | [run-read-refusals.test.ts](../../packages/testing/test/kernel/run-read-refusals.test.ts): "%s fails with core.request_not_allowed" |
| E6 | `continues` | The reference is the module's own and a reason is given. | No answer is sent here; the answer is the plain text. The key service logs it with its reason; nothing is recorded. | [answer-secret.test.ts](../../packages/core/src/interpreter/answer-secret.test.ts): "its own decoded reference opens"; "a configuration secret opens only for its own backend and module" |

<!-- src: packages/core/src/interpreter/answer-secret.ts:19-33, packages/core/src/interpreter/answer-secret.ts:35-75, packages/core/src/interpreter/refuse-request.ts:8-15, packages/core/src/keys/config-secrets.ts:118-126, packages/core/src/interpreter/answer-secret.test.ts:29, packages/core/src/interpreter/answer-secret.test.ts:33, packages/core/src/interpreter/answer-secret.test.ts:41, packages/core/src/interpreter/answer-secret.test.ts:47, packages/testing/test/kernel/run-read-refusals.test.ts:19 -->

## Steps

- **S1** The operation selects the answerer.
- **S2** Only a decision may issue a secret.
- **S3** `prefix` is a string; `bytes` is a number when given.
- **S4** The key service of the scope issues the token. A decoy data key of the scope is made too, for the lookups of `verify` that find no row.
- **S5** Only a reference the interpreter decoded for the asking module counts, never a plain string. A configuration secret counts for its module and backend, a tenant's in that tenant only.
- **S6** The reason is text with at least one non-space character.
- **S7** The key service opens the secret with its reason in the log.

<!-- src: packages/core/src/interpreter/answer-secret.ts:19-75, packages/core/src/keys/config-secrets.ts:118-126, packages/core/src/interpreter/answer-secret.ts:119-126 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/interpreter/answer-secret.ts:35-75 -->

## Where to go next

- [Verify a secret token](verify-a-secret-token.md): compare a presented token with a verifier.
- [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md): how every request reaches its answerer.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
