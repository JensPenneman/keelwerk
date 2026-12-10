# Resolve an operator token

<!-- page: template=flow-page/1 head=a1eff492 -->

A token presented at an operator host becomes an operator principal, or one refusal that does not tell which check failed.

<!-- src: packages/core/src/principals/operator-token-resolver.ts:17-74 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Resolve the credentials of a call](resolve-the-credentials-of-a-call.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator host gets a token"])
  S1{"Format fits and prefix is kwo?"}
  S2{"A token row has the public id?"}
  S3{"The sealed verifier opens?"}
  S4{"The key service checks the secret?"}
  S5{"Secret matches and token is live?"}
  E1(["E1: core.unauthenticated 401"])
  E2(["E2: core.unauthenticated 401"])
  E3(["E3: core.unauthenticated 401"])
  E4(["E4: core.unauthenticated 401"])
  E5(["E5: passed through"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"read fails"| E5
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"read fails"| E5
  S3 -->|"yes"| S4
  S4 -->|"fails"| E5
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5,E6 neutral
  class E1,E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unauthenticated` | The token does not fit `<prefix>_<public id>_<secret>`, or its prefix is not `kwo`. | 401: "The operator token was not accepted." | [core-actions.test.ts](../../packages/testing/test/kernel/core-actions.test.ts): "an unknown, tampered, expired or revoked token is unauthenticated" |
| E2 | `core.unauthenticated` | No `core.operatorToken` row has the token's public id. | 401: "The operator token was not accepted." | [core-actions.test.ts](../../packages/testing/test/kernel/core-actions.test.ts): "an unknown, tampered, expired or revoked token is unauthenticated" |
| E3 | `core.unauthenticated` | The row's verifier is not sealed text, or no key opens it. | 401: "The operator token was not accepted." | `packages/core/src/principals/operator-token-resolver.ts:33-36` |
| E4 | `core.unauthenticated` | The secret does not match, the key is destroyed, the token expired or it is revoked. | 401: "The operator token was not accepted." | [core-actions.test.ts](../../packages/testing/test/kernel/core-actions.test.ts): "an unknown, tampered, expired or revoked token is unauthenticated" |
| E5 | `passed through` | A control store read or the key check fails. | The error unchanged. | `packages/core/src/principals/operator-token-resolver.ts:31-41` |
| E6 | `continues` | The secret matches and the token has not expired or been revoked. | No answer is sent; the call goes on as an operator at the deployment scope. | [core-actions.test.ts](../../packages/testing/test/kernel/core-actions.test.ts): "a remote carrier with the token is an operator at the deployment scope" |

<!-- src: packages/core/src/principals/operator-token-resolver.ts:27-36, packages/core/src/principals/operator-token-resolver.ts:52-59, packages/core/src/principals/operator-token-resolver.ts:60-72, packages/testing/test/kernel/core-actions.test.ts:71, packages/testing/test/kernel/core-actions.test.ts:29, packages/core/src/principals/operator-token-resolver.ts:31-41 -->

## Steps

- **S1** A token is `<prefix>_<public id>_<secret>`. The prefix of operator tokens is `kwo`; the public id has 26 characters.
- **S2** The row is found in the control store by the public id.
- **S3** The row keeps a sealed verifier, never the secret. The control store opens it.
- **S4** The key service compares the presented token with the opened value under the deployment key, in constant time. A destroyed key logs one warning per token and counts as a mismatch.
- **S5** The row needs an expiry in the future and no revocation. Every failed check gives the same message, so the answer does not tell which one failed.

<!-- src: packages/core/src/principals/operator-token-resolver.ts:25-59, packages/core/src/keys/parse-token.ts:1-14, packages/core/src/core-module/operator-token-prefix.ts:2 -->

An accepted token is logged as `operator token used` with its id and label. The principal is an operator with the token's id, the claim `label`, no roles or memberships, no tenant or backend, and the row's expiry.

<!-- src: packages/core/src/principals/operator-token-resolver.ts:60-72 -->

## Settings and limits

- The prefix is `kwo`; the secret has 26 to 205 characters.
- `operatorHosts`: invoker option, `readonly string[]`, taken from the deployment's `operator.hosts`, default `[]`; a token counts only at these hosts.

<!-- src: packages/core/src/keys/parse-token.ts:1, packages/core/src/core-module/operator-token-prefix.ts:2, packages/core/src/runtime/invoker-options-of.ts:65, packages/core/src/invoker/stages/resolve-principal.ts:67-82 -->

## Where to go next

- [Resolve the credentials of a call](resolve-the-credentials-of-a-call.md): where a presented token is routed to this check.
- [Check expiry and tenant entry](check-expiry-and-tenant-entry.md): the expiry of the principal this page returns.
- [Life of an action call](life-of-an-action-call.md): the call this check belongs to.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
