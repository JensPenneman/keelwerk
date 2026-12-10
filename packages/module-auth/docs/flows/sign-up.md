# Sign up

<!-- page: template=flow-page/1 head=a1eff492 -->

A visitor creates a password credential under a new opaque subject; with the Accounts module in the app, the profile follows in the same unit.

<!-- src: packages/module-auth/src/actions/sign-up.ts:18-58, packages/module-auth/src/conditional/when-accounts/reactions/register-profile.ts:12-28 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A visitor calls auth.signUp"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Password long enough?"}
  S4{"Registration open?"}
  S5{"Does a live password hold the identifier?"}
  S6["Create the credential and its event"]
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: auth.identifier_taken 409"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 --> E5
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

| End | Result                  | When                                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                          |
| --- | ----------------------- | ------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                | Shared endings of every action call: a common step refuses the call first.                 | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                               |
| E2  | `core.validation`       | The password has fewer than `minPasswordLength` or more than 256 characters.               | 422 with an issue on `password`: "The password must have at least 15 characters." with the configured number.                     | [password-length.test.ts](../../test/password-length.test.ts): "sign-up refuses a password shorter than 15 and names the field"; [password-length.test.ts](../../test/password-length.test.ts): "a password of more than 256 code points is refused, 256 passes"                   |
| E3  | `core.forbidden`        | The Accounts module is in the app and its registration is closed.                          | 403: "Self-registration is disabled."                                                                                             | [with-accounts.test.ts](../../test/with-accounts.test.ts): "self-registration off refuses every sign-up as forbidden and leaves no credential behind"                                                                                                                              |
| E4  | `auth.identifier_taken` | A live password holds the identifier, or the Accounts module reports the address as taken. | 409: "This identifier already has a password."                                                                                    | [alone.test.ts](../../test/alone.test.ts): "sign-up answers a reference, and the same identifier is auth.identifier_taken whatever its case"; [alone.test.ts](../../test/alone.test.ts): "two concurrent sign-ups of one identifier: one succeeds, one is refused"                 |
| E5  | `ok`                    | Every check passes and the credential is written.                                          | 200 with `credentialId`.                                                                                                          | [alone.test.ts](../../test/alone.test.ts): "sign-up answers a reference, and the same identifier is auth.identifier_taken whatever its case"; [with-accounts.test.ts](../../test/with-accounts.test.ts): "sign-up creates the profile and links it: the profile id is the subject" |

<!-- src: packages/module-auth/src/actions/sign-up.ts:18-58, packages/module-auth/src/conditional/when-accounts/reactions/register-profile.ts:12-28, packages/module-auth/test/password-length.test.ts:32, packages/module-auth/test/password-length.test.ts:54, packages/module-auth/test/with-accounts.test.ts:75, packages/module-auth/test/alone.test.ts:26, packages/module-auth/test/alone.test.ts:39, packages/module-auth/test/with-accounts.test.ts:34 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** The new password is counted in code points: at least `minPasswordLength`, at most 256. No composition rule applies.
- **S4** Only when the Accounts module is in the app: its registration gate answers first, so a closed registration answers every address alike.
- **S5** A live password credential with the same identifier, in any letter case, refuses the sign-up. With the Accounts module, a profile that already holds the address gives the same answer.
- **S6** The credential gets a new opaque subject, a hashed verifier and a `signedUp` event. With the Accounts module, it then takes the new profile's id as subject.

<!-- src: packages/module-auth/src/actions/sign-up.ts:18-58, packages/module-auth/src/conditional/when-accounts/reactions/register-profile.ts:12-28 -->

## Settings and limits

- `minPasswordLength`: setting, integer `8` to `64`, default `15`; the shortest new password.
- At most 256 characters in a password.
- `addressAttemptsPerMinute`: setting, integer from `1`, default `10`; attempts per minute per remote address, shared with login.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/actions/sign-up.ts:18-58, packages/module-auth/src/conditional/when-accounts/reactions/register-profile.ts:12-28 -->

## Where to go next

- [Log in](log-in.md): the new person signs in.
- [Register a profile](register-a-profile.md): the profile is created with the Accounts module.
- [Link a profile](link-a-profile.md): the credential takes the profile id.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
