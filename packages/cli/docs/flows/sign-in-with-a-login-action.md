# Sign in with a login action

<!-- page: template=flow-page/1 head=a1eff492 -->

The command login finds the deployment's login action, asks for its inputs, invokes it and keeps the token it answers with.

<!-- src: packages/cli/src/commands/login/login.ts:1-134, packages/cli/src/commands/login/prompt-login-inputs.ts:1-49, packages/cli/src/commands/login/login-actions-of.ts:1-6 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Sign in](sign-in.md).

## Diagram

```mermaid
flowchart TD
  START(["The login command has no --token"])
  S1{"Named action is offered?"}
  S2{"A login action is offered?"}
  S3{"Only one login action?"}
  S4{"Inputs given or promptable?"}
  S5{"Deployment accepts the login?"}
  S6{"Answer holds the token?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: usage error exit 2"])
  E4(["E4: usage error exit 2"])
  E5(["E5: passed through"])
  E6(["E6: cli.login_without_token exit 1"])
  E7(["E7: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"no"| E6
  S6 -->|"yes"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E7 ok
  class E1,E2,E3,E4,E5,E6 err
```

## Endings

| End | Result                    | When                                                                               | The caller receives                                 | Proved by                                                                                                                                                                                                                       |
| --- | ------------------------- | ---------------------------------------------------------------------------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`             | `--action` names an action that is not a login action.                             | Exit 2 and the name.                                | [login.test.ts](../../test/login.test.ts): "a login action that is not offered is refused by name"                                                                                                                              |
| E2  | `usage error`             | The deployment offers no login action.                                             | Exit 2; the message names `keelwerk login --token`. | [login.test.ts](../../test/login.test.ts): "a deployment that offers no login action says so"                                                                                                                                   |
| E3  | `usage error`             | Several login actions are offered and `--action` is not given.                     | Exit 2; the message lists the actions.              | none                                                                                                                                                                                                                            |
| E4  | `usage error`             | Without a terminal a required field is missing, or more than one secret is needed. | Exit 2 and the name of the field.                   | [login.test.ts](../../test/login.test.ts): "with standard input not a terminal a missing e-mail is a usage error, never the password"                                                                                           |
| E5  | `passed through`          | The login action answers with an error.                                            | The exit code of the error kind; nothing is stored. | [login.test.ts](../../test/login.test.ts): "a refused login stores nothing and exits with the kind of the error"                                                                                                                |
| E6  | `cli.login_without_token` | The answer has no token member.                                                    | Exit 1 (internal); nothing is stored.               | none                                                                                                                                                                                                                            |
| E7  | `ok`                      | The token is stored under the profile.                                             | Exit 0 and "Signed in to <profile>".                | [login.test.ts](../../test/login.test.ts): "finds the login action, asks for its inputs, stores the token field and prints no secret"; [login.test.ts](../../test/login.test.ts): "inputs given with --input are not asked for" |

<!-- src: packages/cli/src/commands/login/login.ts:1-134, packages/cli/src/commands/login/prompt-login-inputs.ts:1-49, packages/cli/src/commands/login/login-actions-of.ts:1-6, packages/cli/test/login.test.ts:1-257 -->

## Steps

- **S1** `--action <ref>` chooses one of the login actions; those are the actions whose hints carry a login.
- **S2** Without `--action` and with exactly one login action, that one is used.
- **S3** Several actions need `--action`.
- **S4** `--input` gives some inputs; the rest are prompted, a secret without echo. Without a terminal a missing field is an error.
- **S5** The login is sent without any stored credential, so a stale one is never sent first.
- **S6** The token is the member named by the hint `tokenField`, default `token`.

<!-- src: packages/cli/src/commands/login/login.ts:1-134, packages/cli/src/commands/login/prompt-login-inputs.ts:1-49, packages/cli/src/commands/login/login-actions-of.ts:1-6 -->

## Settings and limits

- `--action`: flag, an action reference; `--input`: flag, JSON text, `@file` or `-`.

<!-- src: packages/cli/src/commands/login/login.ts:1-134, packages/cli/src/commands/login/prompt-login-inputs.ts:1-49, packages/cli/src/commands/login/login-actions-of.ts:1-6 -->

## Where to go next

- [Sign in](sign-in.md): the whole command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
