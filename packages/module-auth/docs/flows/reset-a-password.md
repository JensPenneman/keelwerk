# Reset a password

<!-- page: template=flow-page/1 head=a1eff492 -->

A visitor spends a one-time reset token to set a new password; every session of the person ends.

<!-- src: packages/module-auth/src/actions/reset-password.ts:16-56 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Deliver a password reset](deliver-a-password-reset.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A visitor calls auth.resetPassword"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"New password long enough?"}
  S4{"Is the reset link valid?"}
  S5["Set password, end the sessions"]
  E1(["E1: shared"])
  E2(["E2: core.validation 422"])
  E3(["E3: auth.reset_token_invalid 401"])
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

| End | Result                     | When                                                                             | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                         |
| --- | -------------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                   | Shared endings of every action call: a common step refuses the call first.       | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                              |
| E2  | `core.validation`          | The new password has fewer than `minPasswordLength` or more than 256 characters. | 422 with an issue on `newPassword`; the token is not spent.                                                                       | [password-length.test.ts](../../test/password-length.test.ts): "resetPassword checks the length before it spends the token"                                                                                                                       |
| E3  | `auth.reset_token_invalid` | The token is forged, unknown, used or expired, or its credential is gone.        | 401: "This reset link is invalid, expired or already used."; the same answer for every case.                                      | [reset-flow.test.ts](../../test/reset-flow.test.ts): "a forged token is invalid"; [reset-flow.test.ts](../../test/reset-flow.test.ts): "a link lasts 30 minutes: 29:59 succeeds, 30:00 fails"                                                     |
| E4  | `ok`                       | The token is valid and unused.                                                   | 200 with `reset` set to true.                                                                                                     | [reset-flow.test.ts](../../test/reset-flow.test.ts): "a link works once and revokes every session"; [reset-flow.test.ts](../../test/reset-flow.test.ts): "a newly issued link retires the one before it, and a reset retires any other open link" |

<!-- src: packages/module-auth/src/actions/reset-password.ts:16-56, packages/module-auth/test/password-length.test.ts:63, packages/module-auth/test/reset-flow.test.ts:93, packages/module-auth/test/reset-flow.test.ts:42, packages/module-auth/test/reset-flow.test.ts:31, packages/module-auth/test/reset-flow.test.ts:61 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** The length is checked before the token is read, so a refused password does not spend the link.
- **S4** The token must have the prefix `prt`, name a row, verify against it, be unused and expire after now. Failed attempts count against the token in the common steps.
- **S5** The token is marked used, the verifier is replaced, every other open reset link is retired and every other session of the person is revoked.

<!-- src: packages/module-auth/src/actions/reset-password.ts:16-56 -->

## Settings and limits

- `minPasswordLength`: setting, integer `8` to `64`, default `15`; the shortest new password.
- A reset token lives 30 minutes.
- At most 256 characters in a password.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/actions/reset-password.ts:16-56 -->

## Where to go next

- [Log in](log-in.md): the person signs in with the new password.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
