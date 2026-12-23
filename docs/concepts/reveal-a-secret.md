# Reveal a secret

<!-- page: template=flow-page/1 head=1c56deda -->

A caller gives the key service a secret reference and a reason, and receives the secret as text; the reveal is logged with its reason, never with the value.

<!-- src: packages/core/src/keys/create-key-service.ts:169-181 -->

Reached from: [Manage keys and the ledger](manage-keys-and-the-ledger.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller reveals a secret reference"])
  S1{"Reference is a configuration text?"}
  S2{"Backend or tenant key exists?"}
  S3{"Text opens under the key?"}
  S4{"Sealed value parses and opens?"}
  E1(["E1: core.not_found 404"])
  E2(["E2: ok"])
  E3(["E3: core.not_found 404"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S4
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E1
  S3 -->|"yes"| E2
  S4 -->|"no"| E3
  S4 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E4 ok
  class E1,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.not_found` | A configuration text names a backend or tenant with no key, or does not open. | 404 with code `core.not_found`: "the configuration secret is gone". No key is created. | [config-secrets.test.ts](../../packages/core/src/keys/config-secrets.test.ts): "revealing a text that names a backend without a key creates no key"; `packages/core/src/keys/create-key-service.ts:144-148` |
| E2 | `ok` | A configuration text opens under the key of the backend or tenant it names. | No HTTP answer. The secret as UTF-8 text. | [config-secrets.test.ts](../../packages/core/src/keys/config-secrets.test.ts): "seal under the backend key, open through the key service and nowhere else"; [config-secrets.test.ts](../../packages/core/src/keys/config-secrets.test.ts): "a tenant's secret opens through the key service and its text names backend and tenant" |
| E3 | `core.not_found` | The sealed value does not parse, its key is destroyed, or the binding differs. | 404 with code `core.not_found`: "the secret value is gone". | [key-service.test.ts](../../packages/core/src/keys/key-service.test.ts): "fails with not_found once the value key is destroyed" |
| E4 | `ok` | The sealed value opens for the binding it was sealed for. | No HTTP answer. The secret as UTF-8 text. | [key-service.test.ts](../../packages/core/src/keys/key-service.test.ts): "returns the opened value and logs the reason, not the value"; "opens a sealed value only for the binding it was sealed for: one copied to another effect or member is not found" |

<!-- src: packages/core/src/keys/create-key-service.ts:143-148, packages/core/src/keys/create-key-service.ts:172-174, packages/core/src/keys/create-key-service.ts:176-180, packages/core/src/keys/config-secrets.ts:15-18, packages/core/src/keys/config-secrets.ts:89-100, packages/core/src/keys/config-secrets.test.ts:43, packages/core/src/keys/config-secrets.test.ts:25, packages/core/src/keys/config-secrets.test.ts:63, packages/core/src/keys/key-service.test.ts:246, packages/core/src/keys/key-service.test.ts:206, packages/core/src/keys/key-service.test.ts:226 -->

## Steps

- **S1** A configuration text starts with `kwc1.`. Any other reference is read as a sealed value `kwv1.<key id>.<nonce>.<ciphertext>`.
- **S2** The text names a backend, and a tenant's text names the tenant after it. That scope's key is looked up and never created; a missing key is a gone secret.
- **S3** A malformed text, another key version, or a changed tenant, module, member or ciphertext does not open. A tenant text's backend part is checked by the asking module's scope check.
- **S4** A sealed value opens through the unit's key store with the binding the caller expects. The log line carries the reason and, for a sealed value, the key id.

<!-- src: packages/core/src/keys/config-secrets.ts:62-64, packages/core/src/keys/parse-sealed-value-text.ts:4-13, packages/core/src/keys/config-secrets.ts:15-18, packages/core/src/keys/create-key-service.ts:143-148, packages/core/src/keys/config-secrets.ts:66-100, packages/core/src/keys/config-secrets.ts:20-25, packages/core/src/interpreter/answer-secret.ts:23-30, packages/core/src/executors/executor-secrets.ts:64-70, packages/core/src/interpreter/answer-secret.test.ts:47, packages/core/src/keys/create-key-service.ts:176-180 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/keys/create-key-service.ts:169-181 -->

## Where to go next

- [Issue and verify a token](issue-and-verify-a-token.md): tokens under a scope key.
- [Manage keys and the ledger](manage-keys-and-the-ledger.md): the key service as a whole.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
