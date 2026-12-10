# Log in

<!-- page: template=flow-page/1 head=a1eff492 -->

A person proves a password and receives a session token, shown once, that each request presents as a cookie or a bearer token.

<!-- src: packages/module-auth/src/actions/login.ts:17-85 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Sign up](sign-up.md), [Resolve a session](resolve-a-session.md), [Change a password](change-a-password.md), [Reset a password](reset-a-password.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls auth.login"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Does the password match?"}
  S4{"Is the credential under its login cap?"}
  S5["Open the session"]
  E1(["E1: shared"])
  E2(["E2: auth.invalid_credentials 401"])
  E3(["E3: core.rate_limited 429"])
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

| End | Result                     | When                                                                                   | The caller receives                                                                                                                      | Proved by                                                                                                                                                                                                                                                             |
| --- | -------------------------- | -------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                   | Shared endings of every action call: a common step refuses the call first.             | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them.        | none                                                                                                                                                                                                                                                                  |
| E2  | `auth.invalid_credentials` | No live password credential holds the identifier, or the password is wrong.            | 401: "Unknown identifier or wrong password."; the same answer for both.                                                                  | [alone.test.ts](../../test/alone.test.ts): "login opens a session; a wrong password and an unknown identifier fail alike"; [login-cap.test.ts](../../test/login-cap.test.ts): "a wrong password never charges the cap, and is answered as a wrong password beyond it" |
| E3  | `core.rate_limited`        | The credential already opened `successfulLoginsPerMinute` sessions in the last minute. | 429 with a retry time; nothing is written.                                                                                               | [login-cap.test.ts](../../test/login-cap.test.ts): "a login after the cap within the minute is refused and appends nothing"                                                                                                                                           |
| E4  | `ok`                       | The password matches and the credential is under its cap.                              | 200 with `sessionToken`, `sessionId`, `expiresAt`; over HTTP the token travels in the cookie `__Host-keelwerk_session`, not in the body. | [alone.test.ts](../../test/alone.test.ts): "login opens a session; a wrong password and an unknown identifier fail alike"; [alone.test.ts](../../test/alone.test.ts): "an authenticated call passes through the session resolver by cookie and by bearer token"       |

<!-- src: packages/module-auth/src/actions/login.ts:17-85, packages/module-auth/test/alone.test.ts:54, packages/module-auth/test/login-cap.test.ts:50, packages/module-auth/test/login-cap.test.ts:32, packages/module-auth/test/alone.test.ts:72 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** An unknown identifier is checked against a dummy hash at the same cost. Failed attempts also count against the identifier in the common steps.
- **S4** Sessions of the credential opened in the last 60 seconds are counted. A password change and a passkey sign-in count too.
- **S5** The session row stores the token verifier, never the token. An old-parameter hash is replaced. With the Accounts module, a job sets `lastLoginAt` on the profile.

<!-- src: packages/module-auth/src/actions/login.ts:17-85 -->

## Settings and limits

- `successfulLoginsPerMinute`: setting, integer from `1`, default `6`; sessions per credential per minute.
- `sessionIdleMinutes`: setting, integer from `5`, default `720`; the idle lifetime of a session.
- `sessionAbsoluteDays`: setting, integer from `1`, default `30`; the longest lifetime of a session.
- `identifierFailedAttempts`: setting, integer from `1`, default `5`; failed attempts per identifier within `identifierFailureWindowMinutes` (default `15`).
- `addressAttemptsPerMinute`: setting, integer from `1`, default `10`; attempts per minute per remote address.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/actions/login.ts:17-85 -->

## Where to go next

- [Resolve a session](resolve-a-session.md): the session token on each request.
- [Change a password](change-a-password.md): the person changes the password.
- [Log out](log-out.md): the person ends the session.
- [Ask who is calling](ask-who-is-calling.md): the person reads their own subject.
- [Record a login](record-a-login.md): the login time reaches the profile.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
