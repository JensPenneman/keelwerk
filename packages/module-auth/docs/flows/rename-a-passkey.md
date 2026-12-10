# Rename a passkey

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person gives one of their credentials a name that the passkey list shows as its label.

<!-- src: packages/module-auth/src/actions/credential/rename.ts:8-34 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [List passkeys](list-passkeys.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls auth.credential.rename"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Signed in with a session?"}
  S4{"Is it an own, unrevoked credential?"}
  S5{"Is the label 1 to 60 characters?"}
  S6{"Is the trimmed label empty?"}
  S7["Write the trimmed name"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.validation 422"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"yes"| E4
  S6 -->|"no"| S7
  S7 --> E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E5 ok
  class E2,E3,E4 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result            | When                                                                                                            | The caller receives                                                                                                               | Proved by                                                                                                                                                            |
| --- | ----------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`          | Shared endings of every action call: a common step refuses the call first.                                      | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                 |
| E2  | `core.forbidden`  | The caller is not a person signed in with a session.                                                            | 403, with the session-only reason for a person of another resolver; an anonymous caller is answered 401 by the common steps.      | [passkey-link-access.test.ts](../../test/passkey-link-access.test.ts): "a rename or a list by nobody, another resolver or an operator is refused and writes nothing" |
| E3  | `core.not_found`  | The credential belongs to another subject, is revoked, or does not exist.                                       | 404; the answer says the credential does not exist.                                                                               | [passkey-rename.test.ts](../../test/passkey-rename.test.ts): "refuses another subject's credential and a revoked one"                                                |
| E4  | `core.validation` | `label` is outside 1 to 60 characters, holds a control character or a lone surrogate, or is empty once trimmed. | 422 with an issue on `label`; once trimmed an empty label answers "The name is empty."                                            | [passkey-rename.test.ts](../../test/passkey-rename.test.ts): "refuses an empty name, one of 61 characters, a control character and a lone surrogate"                 |
| E5  | `ok`              | Every check passes.                                                                                             | 200 with `credentialId`; no hidden field leaves with it.                                                                          | [passkey-rename.test.ts](../../test/passkey-rename.test.ts): "stores the trimmed name, which the list answers as label, and leaves label unwritten"                  |

<!-- src: packages/module-auth/src/actions/credential/rename.ts:15-33, packages/module-auth/src/policies/credential/session-only.ts:8-14, packages/module-auth/src/policies/credential/self-rename.ts:5-10, packages/module-auth/src/policies/credential/already-revoked.ts:5-9, packages/module-auth/src/lib/passkey-name-pattern.ts:2, packages/core/src/write-path/load-target.ts:53-61, packages/module-auth/test/passkey-link-access.test.ts:43, packages/module-auth/test/passkey-rename.test.ts:86, packages/module-auth/test/passkey-rename.test.ts:63, packages/module-auth/test/passkey-rename.test.ts:42 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1.
- **S3** The rule `sessionOnly` denies a person whose principal reference does not name this module's session resolver.
- **S4** The rule `selfRename` limits a person to their own credentials; the rule `alreadyRevoked` hides revoked ones. A row outside both is not found.
- **S5** The pattern allows any character but a control character, and no lone surrogate.
- **S6** The label is trimmed and must not be empty.
- **S7** The trimmed text is written to the sealed `name`. A person may rename at any time, so no recent sign-in is asked for.

<!-- src: packages/module-auth/src/actions/credential/rename.ts:15-33, packages/module-auth/src/policies/credential/self-rename.ts:5-10, packages/module-auth/src/policies/credential/already-revoked.ts:5-9 -->

## Settings and limits

- `label`: 1 to 60 characters.

<!-- src: packages/module-auth/src/actions/credential/rename.ts:6-19 -->

## Where to go next

- [List passkeys](list-passkeys.md): the name shows as `label`.
- [Remove a passkey](remove-a-passkey.md): the person removes a credential.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
