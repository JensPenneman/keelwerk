# Resolve a test secret

<!-- page: template=flow-page/1 head=a1eff492 -->

The test runtime asks its secret provider for the master key; the provider holds that one fixed key and nothing else.

<!-- src: packages/testing/src/harness/test-secrets.ts:7-11 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Start a test runtime](start-a-test-runtime.md).

## Diagram

```mermaid
flowchart TD
  START(["The runtime resolves a secret"])
  S1{"Is the reference the test master key?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When                                         | The caller receives                               | Proved by                                         |
| --- | ------ | -------------------------------------------- | ------------------------------------------------- | ------------------------------------------------- |
| E1  | `ok`   | The reference is `KEELWERK_TEST_MASTER_KEY`. | The fixed master key of 32 bytes, as base64 text. | `packages/testing/src/harness/test-secrets.ts:10` |
| E2  | `ok`   | The reference is any other.                  | Nothing: the provider holds no other secret.      | `packages/testing/src/harness/test-secrets.ts:10` |

<!-- src: packages/testing/src/harness/test-secrets.ts:5-11, packages/testing/src/harness/test-master-key-name.ts:2, packages/testing/src/harness/test-master-key-bytes.ts:2 -->

## Steps

- **S1** The provider has the id `test.secrets`. The key is 32 bytes of the value 7 and is never a real secret; the runtime names it as its master key.

<!-- src: packages/testing/src/harness/test-secrets.ts:8-10, packages/testing/src/harness/start-test-runtime.ts:161 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/testing/src/harness/test-secrets.ts:7-11 -->

## Where to go next

- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
