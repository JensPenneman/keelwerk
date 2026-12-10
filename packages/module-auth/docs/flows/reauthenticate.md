# Reauthenticate

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person confirms their password, so the session counts as freshly authenticated.

<!-- src: packages/module-auth/src/actions/reauthenticate.ts:6-31 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Change a password](change-a-password.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls auth.reauthenticate"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Signed in with a session?"}
  S4{"Is the password right?"}
  S5["Set authenticatedAt to now"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: auth.invalid_credentials 401"])
  E4(["E4: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> E4
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E4 ok
  class E2,E3 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                     | When                                                                                  | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                           |
| --- | -------------------------- | ------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                   | Shared endings of every action call: a common step refuses the call first.            | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                |
| E2  | `core.forbidden`           | The caller is not a person signed in with a session.                                  | 403, with the session-only reason for a person of another resolver; an anonymous caller is answered 401 by the common steps.      | [session-only.test.ts](../../test/session-only.test.ts): "a principal of another resolver is refused every command that changes how its owner signs in, with one reason"                                                                                                            |
| E3  | `auth.invalid_credentials` | The session row or the live password credential is missing, or the password is wrong. | 401: "Unknown identifier or wrong password."                                                                                      | [passwords.test.ts](../../test/passwords.test.ts): "a recent authentication replaces the current password, and so does reauthenticate"; [abuse-credentials.test.ts](../../test/abuse-credentials.test.ts): "changePassword shares the per-subject failure bucket of reauthenticate" |
| E4  | `ok`                       | The password matches the live password credential of the person.                      | 200 with `authenticatedAt`, the instant now.                                                                                      | [passwords.test.ts](../../test/passwords.test.ts): "a recent authentication replaces the current password, and so does reauthenticate"                                                                                                                                              |

<!-- src: packages/module-auth/src/actions/reauthenticate.ts:11-29, packages/module-auth/src/policies/reauthenticate/session-only.ts:7-12, packages/module-auth/src/policies/reauthenticate/signed-in.ts:5-8, packages/module-auth/src/errors/invalid-credentials.ts:3-5, packages/module-auth/test/session-only.test.ts:24, packages/module-auth/test/passwords.test.ts:143, packages/module-auth/test/abuse-credentials.test.ts:20 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The shared steps also charge a wrong password to the person's failure bucket, which changing the password shares; see [Limit attempts](limit-attempts.md). A refusal is the shared ending E1.
- **S3** The rule `sessionOnly` denies a person whose principal reference does not name this module's session resolver.
- **S4** The session and the live password credential are read. The password is checked against the stored verifier, or a dummy one when none exists, so every refusal costs the same.
- **S5** `authenticatedAt` of the session is set to now. A credential change within `reauthenticateWithinMinutes` then needs no current password.

<!-- src: packages/module-auth/src/actions/reauthenticate.ts:16-29, packages/module-auth/src/policies/reauthenticate/session-only.ts:7-12, packages/module-auth/src/contributions/to-core/fills/invocation-middleware.ts:61-65 -->

## Settings and limits

- `reauthenticateWithinMinutes`: setting, integer from `1`, default `10`; how long a confirmation counts as recent.
- `identifierFailedAttempts`: setting, integer from `1`, default `5`; failed attempts allowed per person within the window.
- `identifierFailureWindowMinutes`: setting, integer from `1`, default `15`; the window of those failures.

<!-- src: packages/module-auth/src/config.ts:12, packages/module-auth/src/config.ts:28-29 -->

## Where to go next

- [Change a password](change-a-password.md): a recent confirmation replaces the current password.
- [Limit attempts](limit-attempts.md): how failed passwords are counted.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
