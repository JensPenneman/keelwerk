# Sign in

<!-- page: template=flow-page/1 head=a1eff492 -->

A person signs in to a deployment and keeps the credential for the current profile; the token is never printed.

<!-- src: packages/cli/src/commands/login/login.ts:1-134, packages/cli/src/commands/login/credential-key-of.ts:1-24 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A person runs login"])
  S1{"Profile can keep a credential?"}
  S2{"Token flag given?"}
  S3[["Sign in with a pasted token"]]
  S4[["Sign in with a login action"]]
  E1(["E1: usage error exit 2"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| S4
  S2 -->|"yes"| S3
  S3 --> E2
  S4 --> E2
  click S3 href "sign-in-with-a-pasted-token.md"
  click S4 href "sign-in-with-a-login-action.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
  class S3,S4 link
```

Links in the diagram: [Sign in with a pasted token](sign-in-with-a-pasted-token.md), [Sign in with a login action](sign-in-with-a-login-action.md).

## Endings

| End | Result        | When                                                          | The caller receives                                                               | Proved by                                                                                                                                                                                                                                           |
| --- | ------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | No named profile, the project, or an operator socket profile. | Exit 2; nothing is stored.                                                        | [login.test.ts](../../test/login.test.ts): "a socket profile has no credential to keep"; [login.test.ts](../../test/login.test.ts): "in a project without a profile it refuses before loading the deployment"                                       |
| E2  | `ok`          | A token is stored.                                            | Exit 0 and the line "Signed in to <profile>"; the credentials file has mode 0600. | [login.test.ts](../../test/login.test.ts): "finds the login action, asks for its inputs, stores the token field and prints no secret"; [login.test.ts](../../test/login.test.ts): "--token stores a pasted token without contacting the deployment" |

<!-- src: packages/cli/src/commands/login/login.ts:1-134, packages/cli/src/commands/login/credential-key-of.ts:1-24, packages/cli/src/context/credentials-file.ts:1-49, packages/cli/test/login.test.ts:1-257 -->

## Steps

- **S1** The credential is stored under the name of a profile; a project connection, no profile and an operator socket profile have none to keep.
- **S2** `--token` stores a token that is pasted; otherwise the deployment signs the person in.
- **S3** The token is read from the terminal or standard input.
- **S4** The deployment offers an action marked as a login; it answers with a token.

<!-- src: packages/cli/src/commands/login/login.ts:1-134, packages/cli/src/commands/login/credential-key-of.ts:1-24, packages/cli/src/context/credentials-file.ts:1-49 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/login/login.ts:1-134, packages/cli/src/commands/login/credential-key-of.ts:1-24, packages/cli/src/context/credentials-file.ts:1-49 -->

## Where to go next

- [Sign in with a login action](sign-in-with-a-login-action.md): the default way.
- [Sign in with a pasted token](sign-in-with-a-pasted-token.md): with `--token`.
- [Sign out](sign-out.md): removes the credential.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
