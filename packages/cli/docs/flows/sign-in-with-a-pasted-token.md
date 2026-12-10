# Sign in with a pasted token

<!-- page: template=flow-page/1 head=a1eff492 -->

The command login stores a token the person pastes, without contacting the deployment.

<!-- src: packages/cli/src/commands/login/login.ts:1-134 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Sign in](sign-in.md).

## Diagram

```mermaid
flowchart TD
  START(["The login command has --token"])
  S1["Read the token"]
  S2{"Token is not empty?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result        | When                    | The caller receives                                                   | Proved by                                                                                                    |
| --- | ------------- | ----------------------- | --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| E1  | `usage error` | The token is empty.     | Exit 2 and the message "The token is empty."                          | none                                                                                                         |
| E2  | `ok`          | The token is not empty. | Exit 0; the token is stored under the profile and no request is sent. | [login.test.ts](../../test/login.test.ts): "--token stores a pasted token without contacting the deployment" |

<!-- src: packages/cli/src/commands/login/login.ts:1-134, packages/cli/test/login.test.ts:1-257 -->

## Steps

- **S1** With a terminal the token is prompted for without echo; otherwise it is read from standard input and trimmed.
- **S2** A blank token is refused.

<!-- src: packages/cli/src/commands/login/login.ts:1-134 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/login/login.ts:1-134 -->

## Where to go next

- [Sign in](sign-in.md): the whole command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
