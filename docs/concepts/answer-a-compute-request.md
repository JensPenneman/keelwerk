# Answer a compute request

<!-- page: template=flow-page/1 head=a1eff492 -->

A handler hashes a password, verifies one against a stored verifier, or asks whether a verifier needs a stronger hash, and the interpreter answers off the event loop.

<!-- src: packages/core/src/interpreter/answer-compute.ts:8-37 -->

Reached from: [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md).

A verifier is the stored result of hashing a password. When a row keeps it sealed (text that starts `kwv1`), the interpreter opens it with the scope's key before it checks anything.

## Diagram

```mermaid
flowchart TD
  START(["A handler yields a compute"])
  S1{"Operation is argon2idNeedsRehash?"}
  S2{"Verifier is a string?"}
  S3["Open the verifier if it is sealed"]
  S4{"Operation is argon2idHash?"}
  S5{"Password and salt have the right types?"}
  S6{"Verifier and password are strings?"}
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: continues"])
  E3(["E3: core.request_not_allowed 500"])
  E4(["E4: continues"])
  E5(["E5: core.request_not_allowed 500"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S4
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> E2
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 -->|"no"| E3
  S5 -->|"yes"| E4
  S6 -->|"no"| E5
  S6 -->|"yes"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E4,E6 neutral
  class E1,E3,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | `argon2idNeedsRehash` gets an argument that is no string. | 500: the request "is not allowed here: it takes a verifier". | none |
| E2 | `continues` | The verifier is a string. | No answer is sent here; the answer is a flag: whether the parameters are weaker than the current ones. A sealed verifier whose key is gone answers `false`. | [answer-compute.test.ts](../../packages/core/src/interpreter/answer-compute.test.ts): "compares the parameters of the opened text, not of the sealed one"; "a bare hash is compared as it is and a verifier whose key is gone is left alone" |
| E3 | `core.request_not_allowed` | `argon2idHash` gets a first argument that is no string, or a second that is no byte array. | 500: "it takes a password and a salt". | none |
| E4 | `continues` | The password is a string and the salt a byte array. | No answer is sent here; the answer is the hash from the compute pool. | none |
| E5 | `core.request_not_allowed` | The operation is any other, `argon2idVerify`, and an argument is no string. | 500: "it takes a verifier and a password". | none |
| E6 | `continues` | The verifier and the password are strings. | No answer is sent here; the answer is `true` or `false`. A sealed verifier whose key is gone answers `false`. | [answer-compute.test.ts](../../packages/core/src/interpreter/answer-compute.test.ts): "opens a sealed verifier before checking it"; "a verifier whose key is gone never verifies, and a bare hash still checks" |

<!-- src: packages/core/src/interpreter/answer-compute.ts:13-37, packages/core/src/interpreter/refuse-request.ts:8-15, packages/core/src/interpreter/answer-compute.test.ts:43, packages/core/src/interpreter/answer-compute.test.ts:49, packages/core/src/interpreter/answer-compute.test.ts:62, packages/core/src/interpreter/answer-compute.test.ts:67 -->

## Steps

- **S1** Three operations exist; `argon2idNeedsRehash` is read first, then `argon2idHash`. Any other operation verifies.
- **S2** The first argument is the verifier.
- **S3** A bare hash is compared as it is. A sealed one is opened first; the parameters of the opened text are compared, not those of the sealed text.
- **S4** `argon2idHash` takes a password and a salt.
- **S5** The password is a string and the salt a `Uint8Array`.
- **S6** Verify takes a verifier and a password, both strings; the check runs on the encoded hash.

The answer is reproducible, so nothing is recorded in the decision record.

<!-- src: packages/core/src/interpreter/answer-compute.ts:8-37 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/interpreter/answer-compute.ts:9-37 -->

## Where to go next

- [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md): how every request reaches its answerer.
- [Verify a secret token](verify-a-secret-token.md): the same sealed text for a secret token.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
