# Verify a secret token

<!-- page: template=flow-page/1 head=a1eff492 -->

A handler compares a presented token with a stored verifier, and the work done does not tell whether a row for the token exists.

<!-- src: packages/core/src/interpreter/answer-secret.ts:78-109 -->

Reached from: [Issue and reveal a secret](issue-and-reveal-a-secret.md), [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md).

A verifier is what the key service keeps to check a token. A lookup that finds no row passes the fixed value `absentVerifier` in place of a verifier.

## Diagram

```mermaid
flowchart TD
  START(["A handler yields a verify"])
  S1{"Token and verifier are strings?"}
  S2{"Verifier is the absent verifier?"}
  S3{"Verifier is sealed and its key is gone?"}
  S4["Compare the token in constant time"]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: continues"])
  E3(["E3: continues"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3,E4 neutral
  class E1 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The token or the verifier is no string. | 500: "it takes a token and a verifier". | none |
| E2 | `continues` | The verifier is the absent verifier. | No answer is sent here; the answer is `false`. | none |
| E3 | `continues` | The verifier is sealed text and no key opens it. | No answer is sent here; the answer is `false`. | none |
| E4 | `continues` | The verifier is plain, or a sealed one was opened. | No answer is sent here; the answer is `true` or `false` from the key service. Nothing is recorded. | none |

<!-- src: packages/core/src/interpreter/answer-secret.ts:83-109, packages/core/src/interpreter/refuse-request.ts:8-15 -->

## Steps

- **S1** Both arguments must be strings.
- **S2** The absent verifier means no row holds the key.
- **S3** A sealed verifier is text the key service opened with the scope's key. A verifier whose key is gone cannot match.
- **S4** The key service compares the token with the verifier's value in constant time.

<!-- src: packages/core/src/interpreter/answer-secret.ts:85-109 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/interpreter/answer-secret.ts:83-109 -->

## Where to go next

- [Issue and reveal a secret](issue-and-reveal-a-secret.md): issue a token and open a stored secret.
- [Answer a compute request](answer-a-compute-request.md): the same sealed text for a password.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
