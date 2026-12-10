# Sign out

<!-- page: template=flow-page/1 head=a1eff492 -->

A person removes the credential kept for the current profile.

<!-- src: packages/cli/src/commands/login/logout.ts:1-39, packages/cli/src/commands/login/credential-key-of.ts:1-24 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A person runs logout"])
  S1{"Profile can keep a credential?"}
  S2{"Credential is stored?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: ok exit 0"])
  E3(["E3: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
```

## Endings

| End | Result        | When                                                          | The caller receives                              | Proved by                                                                                                                                                                                                                 |
| --- | ------------- | ------------------------------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | No named profile, the project, or an operator socket profile. | Exit 2.                                          | [login.test.ts](../../test/login.test.ts): "a socket profile has no credential to keep"; [login.test.ts](../../test/login.test.ts): "in a project without a profile it refuses before loading the deployment"             |
| E2  | `ok`          | No credential is stored for the profile.                      | Exit 0 and "No credential stored for <profile>". | [login.test.ts](../../test/login.test.ts): "logout removes the credential and says so when there is none"                                                                                                                 |
| E3  | `ok`          | A credential is stored.                                       | Exit 0 and "Signed out of <profile>".            | [login.test.ts](../../test/login.test.ts): "logout removes the credential and says so when there is none"; [login.test.ts](../../test/login.test.ts): "a profile that names another credential key keeps the token there" |

<!-- src: packages/cli/src/commands/login/logout.ts:1-39, packages/cli/src/commands/login/credential-key-of.ts:1-24, packages/cli/test/login.test.ts:1-257 -->

## Steps

- **S1** As for `login`: a named profile that is not an operator socket profile.
- **S2** The credentials file is read and the key of the profile removed; the file is written only when something was removed.

<!-- src: packages/cli/src/commands/login/logout.ts:1-39, packages/cli/src/commands/login/credential-key-of.ts:1-24 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/login/logout.ts:1-39, packages/cli/src/commands/login/credential-key-of.ts:1-24 -->

## Where to go next

- [Sign in](sign-in.md): stores a credential.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
