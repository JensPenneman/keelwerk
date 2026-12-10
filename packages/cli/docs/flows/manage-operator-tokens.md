# Manage operator tokens

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator issues, lists or revokes the tokens that give access to the deployment level of an app.

<!-- src: packages/cli/src/commands/operator/token-issue.ts:1-34, packages/cli/src/commands/operator/token-list.ts:1-36, packages/cli/src/commands/operator/token-revoke.ts:1-29, packages/cli/src/commands/operator/run-operator-action.ts:1-64 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs operator token"])
  S1["Send the token action"]
  S2{"Deployment accepts the call?"}
  S3["Print the answer"]
  E1(["E1: passed through"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result           | When                               | The caller receives                                | Proved by                                                                                                                                                                                                                                                          |
| --- | ---------------- | ---------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `passed through` | The deployment refuses the action. | The exit code of the error kind.                   | [operator-token.test.ts](../../test/operator-token.test.ts): "a refusal ends the command with the exit code of its kind"                                                                                                                                           |
| E2  | `ok`             | The action succeeds.               | Exit 0 and the result in the chosen output format. | [operator-token.test.ts](../../test/operator-token.test.ts): "issue asks core.operatorToken.issue with the label and lifetime and prints the token once"; [operator-token.test.ts](../../test/operator-token.test.ts): "list follows pageInfo until the last page" |

<!-- src: packages/cli/src/commands/operator/token-issue.ts:1-34, packages/cli/src/commands/operator/token-list.ts:1-36, packages/cli/src/commands/operator/token-revoke.ts:1-29, packages/cli/src/commands/operator/run-operator-action.ts:1-64, packages/cli/test/operator-token.test.ts:1-144 -->

## Steps

- **S1** `token issue` sends `core.operatorToken.issue` with the label (default `cli`) and an optional `--ttl`; `token revoke` sends `core.operatorToken.revoke` with the token id; `token list` sends `core.operatorToken.query`.
- **S2** A refusal becomes a CLI failure with the wire error.
- **S3** `token list` follows `pageInfo.endCursor` until the last page and prints id, label, expiry and revocation; `token issue` prints the token once.

<!-- src: packages/cli/src/commands/operator/token-issue.ts:1-34, packages/cli/src/commands/operator/token-list.ts:1-36, packages/cli/src/commands/operator/token-revoke.ts:1-29, packages/cli/src/commands/operator/run-operator-action.ts:1-64 -->

## Settings and limits

- `--label`: flag, default `cli`.
- `--ttl`: flag, not sent when absent; the deployment sets the lifetime.

<!-- src: packages/cli/src/commands/operator/token-issue.ts:1-34, packages/cli/src/commands/operator/token-list.ts:1-36, packages/cli/src/commands/operator/token-revoke.ts:1-29, packages/cli/src/commands/operator/run-operator-action.ts:1-64 -->

## Where to go next

- [Create a backend](create-a-backend.md): another deployment-level command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
