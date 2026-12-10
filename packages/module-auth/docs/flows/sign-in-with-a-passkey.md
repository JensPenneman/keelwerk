# Sign in with a passkey

<!-- page: template=flow-page/1 head=a1eff492 -->

A visitor finishes a passkey sign-in that auth.startPasskeySignIn began, and receives a session token, shown once.

<!-- src: packages/module-auth/src/actions/sign-in-with-passkey.ts:34-132, packages/module-auth/src/actions/start-passkey-sign-in.ts:19-65 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Finish a passkey registration](finish-a-passkey-registration.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A visitor calls auth.signInWithPasskey"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Is the challenge of a live ceremony?"}
  S4{"Is the answer readable?"}
  S5{"Is a live passkey known by id?"}
  S6{"Do all assertion checks pass?"}
  S7{"Is the passkey under its sign-in cap?"}
  S8["Open session, use the ceremony"]
  E1(["E1: shared"])
  E2(["E2: auth.ceremony_invalid 422"])
  E3(["E3: auth.passkey_refused 422"])
  E4(["E4: auth.unknown_credential 401"])
  E5(["E5: core.rate_limited 429"])
  E6(["E6: ok 200"])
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
  S6 -->|"no"| E3
  S6 -->|"yes"| S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 --> E6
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

| End | Result                    | When                                                                                | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                    |
| --- | ------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                  | Shared endings of every action call: a common step refuses the call first.          | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                         |
| E2  | `auth.ceremony_invalid`   | The challenge is not this tenant's or has expired, or the ceremony was used.        | 422: "This passkey ceremony is unknown, expired or already used."                                                                 | [passkey-sign-in.test.ts](../../test/passkey-sign-in.test.ts): "a used ceremony is invalid, and two sign-ins of one ceremony give one session"; [passkey-sign-in.test.ts](../../test/passkey-sign-in.test.ts): "a ceremony ends at its expiry, and a registration ceremony does not sign in" |
| E3  | `auth.passkey_refused`    | The answer is malformed, or one of the assertion checks fails.                      | 422: "The passkey could not be verified."; the failed check is only logged.                                                       | [passkey-sign-in-refusals.test.ts](../../test/passkey-sign-in-refusals.test.ts): "logs one line with ceremonyId and check, and nothing secret"                                                                                                                                               |
| E4  | `auth.unknown_credential` | No live passkey has the id, or it has no public key.                                | 401: "This passkey is not known here.", so a browser can forget the passkey.                                                      | [passkey-sign-in.test.ts](../../test/passkey-sign-in.test.ts): "a never-registered id, a revoked passkey and a passkey of another tenant are unknown credentials"                                                                                                                            |
| E5  | `core.rate_limited`       | The passkey already opened `successfulLoginsPerMinute` sessions in the last minute. | 429 with a retry time.                                                                                                            | [passkey-sign-in-limits.test.ts](../../test/passkey-sign-in-limits.test.ts): "the seventh sign-in of one passkey in a minute is limited, and passes a minute later"                                                                                                                          |
| E6  | `ok`                      | Every check passes.                                                                 | 200 with `sessionToken`, `sessionId`, `expiresAt`, `subject`, `credentialId`; over HTTP the token travels in the session cookie.  | [passkey-sign-in.test.ts](../../test/passkey-sign-in.test.ts): "starts with options that name no account, and signs in with Ed25519, P-256 and RSA-2048"; [passkey-sign-in.test.ts](../../test/passkey-sign-in.test.ts): "moves the counter, the last use and the backup state"              |

<!-- src: packages/module-auth/src/actions/sign-in-with-passkey.ts:34-132, packages/module-auth/src/actions/start-passkey-sign-in.ts:19-65, packages/module-auth/test/passkey-sign-in.test.ts:244, packages/module-auth/test/passkey-sign-in.test.ts:277, packages/module-auth/test/passkey-sign-in-refusals.test.ts:113, packages/module-auth/test/passkey-sign-in.test.ts:151, packages/module-auth/test/passkey-sign-in-limits.test.ts:103, packages/module-auth/test/passkey-sign-in.test.ts:39, packages/module-auth/test/passkey-sign-in.test.ts:196 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** The start stores no ceremony row; only the first start of a tenant writes the tenant's challenge key onto its relying-party row. No used ceremony may share the id.
- **S4** The browser's answer is read; members the module does not use are accepted and ignored. A refused answer also burns the ceremony in the common steps.
- **S5** The passkey is found by its raw id among live passkeys. A refusal logs the name of the check, never the answer.
- **S6** The checks cover the user handle, the relying party, the client data, the authenticator flags, the signature and the signature counter.
- **S7** A passkey sign-in counts against the same per-minute cap as a login.
- **S8** Counter and backup state are stored if changed, a `loggedIn` event is written, the ceremony is stored as used and a session opens. A presented session ends.

<!-- src: packages/module-auth/src/actions/sign-in-with-passkey.ts:34-132, packages/module-auth/src/actions/start-passkey-sign-in.ts:19-65 -->

## Settings and limits

- `successfulLoginsPerMinute`: setting, integer from `1`, default `6`; sessions per credential per minute.
- A passkey ceremony lasts 5 minutes.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/actions/sign-in-with-passkey.ts:34-132, packages/module-auth/src/actions/start-passkey-sign-in.ts:19-65 -->

## Where to go next

- [Resolve a session](resolve-a-session.md): the session token on each request.
- [Start a passkey sign-in](start-a-passkey-sign-in.md): the call that precedes this one.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
