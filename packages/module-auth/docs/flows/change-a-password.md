# Change a password

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person replaces their password; every other session ends and the current one is rotated into a new session.

<!-- src: packages/module-auth/src/contributions/to-accounts/actions/profile/change-password.ts:27-101, packages/module-auth/src/contributions/to-accounts/policies/profile/self-password.ts:6-10, packages/module-auth/src/contributions/to-accounts/policies/profile/session-only.ts:8-13 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Log in](log-in.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls accounts.profile.changePassword"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Signed in with a session?"}
  S4{"New password long enough?"}
  S5{"Is the current password right?"}
  S6{"Was the person signed in recently?"}
  S7{"Does a password credential exist?"}
  S8{"Is the credential under its login cap?"}
  S9["Set password, rotate the session"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.validation 422"])
  E4(["E4: auth.invalid_credentials 401"])
  E5(["E5: auth.reauthentication_required 403"])
  E6(["E6: core.not_found 404"])
  E7(["E7: core.rate_limited 429"])
  E8(["E8: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"wrong"| E4
  S5 -->|"right"| S7
  S5 -->|"not given"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 -->|"no"| E7
  S8 -->|"yes"| S9
  S9 --> E8
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E8 ok
  class E2,E3,E4,E5,E6,E7 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                           | When                                                                                   | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                              |
| --- | -------------------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `shared`                         | Shared endings of every action call: a common step refuses the call first.             | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                   |
| E2  | `core.forbidden`                 | The caller is not a person signed in with a session.                                   | 403, with the session-only reason for a person of another resolver.                                                               | [session-only.test.ts](../../test/session-only.test.ts): "a principal of another resolver is refused every command that changes how its owner signs in, with one reason"                                                                               |
| E3  | `core.validation`                | The new password has fewer than `minPasswordLength` or more than 256 characters.       | 422 with an issue on `newPassword`.                                                                                               | [password-length.test.ts](../../test/password-length.test.ts): "changePassword refuses a short new password"                                                                                                                                           |
| E4  | `auth.invalid_credentials`       | A current password is given and it is wrong.                                           | 401: "Unknown identifier or wrong password."                                                                                      | [passwords.test.ts](../../test/passwords.test.ts): "a wrong current password is refused even in a recently authenticated session"                                                                                                                      |
| E5  | `auth.reauthentication_required` | No current password is given and the session was not authenticated recently.           | 403: "Confirm your password or sign in again to change a credential."                                                             | [passwords.test.ts](../../test/passwords.test.ts): "a recent authentication replaces the current password, and so does reauthenticate"                                                                                                                 |
| E6  | `core.not_found`                 | The profile has no live password credential.                                           | 404: "This profile has no password to change."                                                                                    | `packages/module-auth/src/contributions/to-accounts/actions/profile/change-password.ts:61`                                                                                                                                                             |
| E7  | `core.rate_limited`              | The credential already opened `successfulLoginsPerMinute` sessions in the last minute. | 429 with a retry time; the old password stays.                                                                                    | [login-cap.test.ts](../../test/login-cap.test.ts): "a change of password after the cap is refused, appends nothing and leaves the old password"                                                                                                        |
| E8  | `ok`                             | Every check passes.                                                                    | 200 with `sessionToken`, `sessionId`, `expiresAt` of the new session; with no session reference the answer is empty.              | [passwords.test.ts](../../test/passwords.test.ts): "changePassword with the current password revokes the other sessions and rotates this one"; [passwords.test.ts](../../test/passwords.test.ts): "changing the password retires the open reset links" |

<!-- src: packages/module-auth/src/contributions/to-accounts/actions/profile/change-password.ts:27-101, packages/module-auth/src/contributions/to-accounts/policies/profile/self-password.ts:6-10, packages/module-auth/src/contributions/to-accounts/policies/profile/session-only.ts:8-13, packages/module-auth/test/session-only.test.ts:24, packages/module-auth/test/password-length.test.ts:80, packages/module-auth/test/passwords.test.ts:106, packages/module-auth/test/passwords.test.ts:143, packages/module-auth/test/login-cap.test.ts:82, packages/module-auth/test/passwords.test.ts:34, packages/module-auth/test/passwords.test.ts:125 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** The rule `selfPassword` allows a person to change their own profile only. The rule `sessionOnly` denies anyone not signed in with a session, such as a key holder.
- **S4** The new password is counted in code points before anything else is read.
- **S5** When `currentPassword` is given it must be right, even in a session that signed in recently. Wrong guesses share the failure bucket of reauthentication.
- **S6** Without a current password, the session must have been authenticated within `reauthenticateWithinMinutes`.
- **S7** The person must hold a live password credential; this check follows the two above.
- **S8** A password change counts against the same per-minute cap as a login.
- **S9** The verifier is replaced, open reset links are retired and every other session is revoked. A new session replaces the current one and records its origin.

<!-- src: packages/module-auth/src/contributions/to-accounts/actions/profile/change-password.ts:27-101, packages/module-auth/src/contributions/to-accounts/policies/profile/self-password.ts:6-10, packages/module-auth/src/contributions/to-accounts/policies/profile/session-only.ts:8-13 -->

## Settings and limits

- `minPasswordLength`: setting, integer `8` to `64`, default `15`; the shortest new password.
- `reauthenticateWithinMinutes`: setting, integer from `1`, default `10`; how recent a sign-in must be.
- `successfulLoginsPerMinute`: setting, integer from `1`, default `6`; sessions per credential per minute.
- At most 256 characters in a password.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/contributions/to-accounts/actions/profile/change-password.ts:27-101, packages/module-auth/src/contributions/to-accounts/policies/profile/self-password.ts:6-10, packages/module-auth/src/contributions/to-accounts/policies/profile/session-only.ts:8-13 -->

## Where to go next

- [Log in](log-in.md): the person signs in with the new password.
- [Reauthenticate](reauthenticate.md): a password confirmation replaces the current password.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
