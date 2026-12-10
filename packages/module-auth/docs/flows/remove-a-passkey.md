# Remove a passkey

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person revokes one of their credentials; a passkey needs a recent sign-in and never the last way to sign in.

<!-- src: packages/module-auth/src/actions/credential/revoke.ts:20-45, packages/module-auth/src/policies/credential/already-revoked.ts:5-9, packages/module-auth/src/policies/credential/self-revoke.ts:5-9 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls auth.credential.revoke"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Signed in with a session?"}
  S4{"Is the credential own and unrevoked?"}
  S5{"Is it a passkey?"}
  S6{"Was the person signed in recently?"}
  S7{"Does another way in remain?"}
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.not_found 404"])
  E4(["E4: auth.reauthentication_required 403"])
  E5(["E5: auth.last_credential 409"])
  E6(["E6: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E6
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 -->|"no"| E5
  S7 -->|"yes"| E6
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E6 ok
  class E2,E3,E4,E5 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                           | When                                                                          | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                                   |
| --- | -------------------------------- | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                         | Shared endings of every action call: a common step refuses the call first.    | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                                                        |
| E2  | `core.forbidden`                 | The caller is not a person signed in with a session.                          | 403, with the session-only reason for a person of another resolver.                                                               | [session-only.test.ts](../../test/session-only.test.ts): "a principal of another resolver is refused every command that changes how its owner signs in, with one reason"                                                                                                                                                    |
| E3  | `core.not_found`                 | The credential belongs to another subject, is revoked, or does not exist.     | 404; the answer says the credential does not exist.                                                                               | `packages/core/src/write-path/load-target.ts:53-61`; `packages/module-auth/src/policies/credential/self-revoke.ts:5-9`; `packages/module-auth/src/policies/credential/already-revoked.ts:5-9`                                                                                                                               |
| E4  | `auth.reauthentication_required` | The credential is a passkey and the session was not authenticated recently.   | 403: "Confirm your password or sign in again to change a credential."                                                             | [passkey-removal.test.ts](../../test/passkey-removal.test.ts): "a session older than the reauthentication window cannot remove a passkey until a new passkey sign-in"                                                                                                                                                       |
| E5  | `auth.last_credential`           | No other live password or passkey bound to the current relying party remains. | 409: "This is the last way to sign in to this account."                                                                           | [passkey-removal.test.ts](../../test/passkey-removal.test.ts): "removes a passkey while another passkey stays, and never the last way to sign in"; [last-credential.postgres.test.ts](../../test/last-credential.postgres.test.ts): "two removals of the last two passkeys: one succeeds, the other is the last credential" |
| E6  | `ok`                             | A password, or a passkey with another way in and a recent sign-in.            | 200; the credential gets a `revoked` event.                                                                                       | [passkey-removal.test.ts](../../test/passkey-removal.test.ts): "removes a passkey while a password stays, ends its sessions and refuses its next sign-in"; [passkey-removal.test.ts](../../test/passkey-removal.test.ts): "a password-only subject revokes its password as before, with no recent sign-in"                  |

<!-- src: packages/module-auth/src/actions/credential/revoke.ts:20-45, packages/module-auth/src/policies/credential/already-revoked.ts:5-9, packages/module-auth/src/policies/credential/self-revoke.ts:5-9, packages/module-auth/test/session-only.test.ts:24, packages/module-auth/test/passkey-removal.test.ts:124, packages/module-auth/test/passkey-removal.test.ts:57, packages/module-auth/test/last-credential.postgres.test.ts:48, packages/module-auth/test/passkey-removal.test.ts:36, packages/module-auth/test/passkey-removal.test.ts:112, packages/core/src/write-path/load-target.ts:53-61 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** The rule `sessionOnly` denies a person who is not signed in with a session of this module.
- **S4** The rule `selfRevoke` limits a person to their own credentials; the rule `alreadyRevoked` hides credentials whose `revokedAt` is set. A row outside both is not found.
- **S5** A password credential is revoked without further checks.
- **S6** The session must have been authenticated within `reauthenticateWithinMinutes`.
- **S7** Other live credentials are read in a serializable unit. A passkey counts only while bound to the current relying party. Revoking a passkey ends its sessions.

<!-- src: packages/module-auth/src/actions/credential/revoke.ts:20-45, packages/module-auth/src/policies/credential/already-revoked.ts:5-9, packages/module-auth/src/policies/credential/self-revoke.ts:5-9 -->

## Settings and limits

- `reauthenticateWithinMinutes`: setting, integer from `1`, default `10`; how recent a sign-in must be.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/actions/credential/revoke.ts:20-45, packages/module-auth/src/policies/credential/already-revoked.ts:5-9, packages/module-auth/src/policies/credential/self-revoke.ts:5-9 -->

## Where to go next

- [Start a passkey registration](start-a-passkey-registration.md): the person adds another passkey.
- [List passkeys](list-passkeys.md): the person reads the passkeys that remain.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
