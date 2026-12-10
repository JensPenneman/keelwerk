# Issue and verify a token

<!-- page: template=flow-page/1 head=a1eff492 -->

The key service issues a token `<prefix>_<public id>_<secret>` under a scope key and checks a presented token against its stored verifier.

<!-- src: packages/core/src/keys/create-key-service.ts:160-168, packages/core/src/keys/issue-secret.ts:8-32, packages/core/src/keys/destroyed-or-wrong.ts:4-15 -->

Reached from: [Manage keys and the ledger](manage-keys-and-the-ledger.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller asks the key service"])
  S1{"Issue or verify?"}
  S2{"Scope key row is stored?"}
  S3{"Creation wins the race?"}
  S4{"Stored key has its level and unwraps?"}
  S5{"Prefix and size are valid?"}
  S6["Make the token and its verifier"]
  S7{"Scope has a key?"}
  S8{"Token matches the verifier?"}
  E1(["E1: retry"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.validation 422"])
  E4(["E4: ok"])
  E5(["E5: ok"])
  E6(["E6: ok"])
  E7(["E7: ok"])
  START --> S1
  S1 -->|"issue"| S2
  S1 -->|"verify"| S7
  S2 -->|"no"| S3
  S2 -->|"yes"| S4
  S3 -->|"no"| E1
  S3 -->|"yes"| S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 --> E4
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 -->|"no"| E6
  S8 -->|"yes"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E4,E5,E6,E7 ok
  class E2,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `retry` | Inside a unit, a concurrent unit created the first scope key first. | No HTTP answer. A retryable `serialization_failure`; the unit reruns and reads the committed row. | [key-service-units.test.ts](../../packages/core/src/keys/key-service-units.test.ts): "a first key lost to a concurrent unit asks for the unit to rerun" |
| E2 | `core.internal` | The stored key is of another level or cannot be unwrapped. | 500 with code `core.internal`: "the" level "key" and its id "cannot be unwrapped". | [key-service.test.ts](../../packages/core/src/keys/key-service.test.ts): "fails loudly, not silently, when a wrapped key cannot be unwrapped" |
| E3 | `core.validation` | The prefix is not lower-case letters and digits, or the secret size is not 16 to 128 bytes. | 422: "A token prefix is lower-case letters and digits, at most 16." or "A token secret has 16 to 128 bytes." | [key-service.test.ts](../../packages/core/src/keys/key-service.test.ts): "honours the secret size and refuses a bad prefix" |
| E4 | `ok` | The scope key is found or created and the arguments are valid. | No HTTP answer. `publicId`, `plain` and `verifier`; the plain token is handed over once. | [key-service.test.ts](../../packages/core/src/keys/key-service.test.ts): "issues `<prefix>_<public id>_<secret>` in base32 and verifies it" |
| E5 | `ok` | The scope has no key; the key the verifier was made under is gone. | No HTTP answer. `verifyOutcome` answers `destroyed`; `verify` answers false and creates no key. | [key-service.test.ts](../../packages/core/src/keys/key-service.test.ts): "verifies nothing for a scope that never had a key, without creating one" |
| E6 | `ok` | The token is malformed or its prefix or secret does not match the verifier. | No HTTP answer. `verifyOutcome` answers `wrong`; `verify` answers false. | [key-service.test.ts](../../packages/core/src/keys/key-service.test.ts): "rejects a wrong prefix, a wrong secret, another scope and malformed tokens" |
| E7 | `ok` | The constant-time comparison of the verifiers agrees. | No HTTP answer. `verifyOutcome` answers `match`; `verify` answers true. | [destroyed-or-wrong.test.ts](../../packages/core/src/keys/destroyed-or-wrong.test.ts): "answers match, wrong and destroyed" |

<!-- src: packages/core/src/keys/create-key-service.ts:64-86, packages/core/src/keys/create-key-service.ts:43-47, packages/core/src/keys/create-key-service.ts:53-55, packages/core/src/keys/issue-secret.ts:18-24, packages/core/src/keys/issue-secret.ts:25-31, packages/core/src/keys/destroyed-or-wrong.ts:13-14, packages/core/src/keys/verify-secret.ts:6-10, packages/core/src/keys/key-service-units.test.ts:42, packages/core/src/keys/key-service.test.ts:155, packages/core/src/keys/key-service.test.ts:64, packages/core/src/keys/key-service.test.ts:35, packages/core/src/keys/key-service.test.ts:76, packages/core/src/keys/key-service.test.ts:48, packages/core/src/keys/destroyed-or-wrong.test.ts:13 -->

## Steps

- **S1** `issue` finds or creates the scope key. `verify` and `verifyOutcome` only look for it and never create one.
- **S2** The cache is read first, keyed by level and scope id; a miss reads the stored row.
- **S3** An owned service shares one creation among concurrent callers and keeps the committed row; another process's row wins. A service bound to a unit creates inside that unit and never writes the shared cache.
- **S4** A key that is read is unwrapped under its master version and cached for the next calls. A verify that finds a key it cannot unwrap fails the same way.
- **S5** The public id is 16 random bytes and the secret is 32 bytes by default, both in lower-case base32.
- **S6** The verifier is derived from the scope key, the prefix and the secret. Only the public id and the verifier are kept.
- **S7** A scope with no key reads `destroyed`: the key the verifier was made under is gone.
- **S8** The comparison runs in constant time; a token that does not parse is `wrong`.

<!-- src: packages/core/src/keys/create-key-service.ts:124-130, packages/core/src/keys/create-key-service.ts:150-154, packages/core/src/keys/create-key-service.ts:58-62, packages/core/src/keys/create-key-service.ts:87-121, packages/core/src/keys/create-key-service.ts:64-86, packages/core/src/keys/issue-secret.ts:25-31, packages/core/src/keys/destroyed-or-wrong.ts:4-15, packages/core/src/keys/verify-secret.ts:5-10 -->

## Settings and limits

- `prefix`: at most 16 characters, lower-case letters and digits, starting with a letter.
- `bytes`: integer `16` to `128`, default `32`; the size of the secret.

<!-- src: packages/core/src/keys/is-token-prefix.ts:2-3, packages/core/src/keys/issue-secret.ts:21-24 -->

## Where to go next

- [Reveal a secret](reveal-a-secret.md): opening a secret by reference.
- [Shred the keys of a subject](shred-the-keys-of-a-subject.md): destroying a subject's keys.
- [Manage keys and the ledger](manage-keys-and-the-ledger.md): the key service as a whole.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
