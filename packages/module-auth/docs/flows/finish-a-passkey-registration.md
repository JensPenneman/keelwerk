# Finish a passkey registration

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person returns the browser's answer to a registration ceremony, and the passkey becomes a way to sign in.

<!-- src: packages/module-auth/src/actions/finish-passkey-registration.ts:21-55, packages/module-auth/src/lib/finish-registration.ts:30-84 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Start a passkey registration](start-a-passkey-registration.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls auth.finishPasskeyRegistration"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Signed in with a session?"}
  S4{"Is it the caller's own open ceremony?"}
  S5{"What do the answer checks give?"}
  S6["Store passkey, use the ceremony"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: auth.ceremony_invalid 422"])
  E4(["E4: auth.passkey_refused 422"])
  E5(["E5: auth.too_many_records 409"])
  E6(["E6: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"ceremony mismatch"| E3
  S5 -->|"refused"| E4
  S5 -->|"cap reached"| E5
  S5 -->|"accepted"| S6
  S6 --> E6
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

| End | Result                  | When                                                                                          | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                        |
| --- | ----------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `shared`                | Shared endings of every action call: a common step refuses the call first.                    | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                             |
| E2  | `core.forbidden`        | The caller is not a person signed in with a session.                                          | 403, with the session-only reason for a person of another resolver.                                                               | [passkey-access.test.ts](../../test/passkey-access.test.ts): "refuses anonymous, another resolver and an operator both actions, and writes nothing"                                                                                                                                              |
| E3  | `auth.ceremony_invalid` | The ceremony is missing, used, expired, foreign, or not from a signed-in start.               | 422: "This passkey ceremony is unknown, expired or already used."                                                                 | [passkey-ceremony.test.ts](../../test/passkey-ceremony.test.ts): "refuses a used ceremony, and two finishes sent together give one credential"; [passkey-ceremony.test.ts](../../test/passkey-ceremony.test.ts): "refuses a ceremony of another subject, of the other tenant and of kind signIn" |
| E4  | `auth.passkey_refused`  | An answer check fails: origin, challenge, flags, key, attestation or an id registered before. | 422: "The passkey could not be verified."; the failed check is only logged and the ceremony is burnt.                             | [passkey-ceremony.test.ts](../../test/passkey-ceremony.test.ts): "refuses an origin outside the list and one of the other tenant"; [passkey-ceremony.test.ts](../../test/passkey-ceremony.test.ts): "a refused finish burns its ceremony"                                                        |
| E5  | `auth.too_many_records` | The person already holds 25 live passkeys.                                                    | 409: "This subject has too many sessions or links to change in one step."                                                         | [last-credential.postgres.test.ts](../../test/last-credential.postgres.test.ts): "two finishes at 24 live passkeys: one passkey is added, the other is refused as too many"                                                                                                                      |
| E6  | `ok`                    | Every check passes.                                                                           | 200 with `credentialId`.                                                                                                          | [passkey-registration.test.ts](../../test/passkey-registration.test.ts): "registers an Ed25519, a P-256 and an RSA-2048 passkey with the stored fields and addedBy session"                                                                                                                      |

<!-- src: packages/module-auth/src/actions/finish-passkey-registration.ts:21-55, packages/module-auth/src/lib/finish-registration.ts:30-84, packages/module-auth/test/passkey-access.test.ts:39, packages/module-auth/test/passkey-ceremony.test.ts:71, packages/module-auth/test/passkey-ceremony.test.ts:141, packages/module-auth/test/passkey-ceremony.test.ts:58, packages/module-auth/test/passkey-ceremony.test.ts:180, packages/module-auth/test/last-credential.postgres.test.ts:91, packages/module-auth/test/passkey-registration.test.ts:90 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** Only a person signed in with a session of this module may finish a registration.
- **S4** The ceremony must be a register ceremony of this person, started by a signed-in start, unused, unexpired and holding its user handle.
- **S5** The relying party must be unchanged and the answer must verify; an id registered before is refused. The cap of 25 holds because the unit is serializable.
- **S6** The credential is stored with `addedBy` set to `session`, no name, and the ceremony is marked used; with the Accounts module the passkey takes the profile id.

<!-- src: packages/module-auth/src/actions/finish-passkey-registration.ts:21-55, packages/module-auth/src/lib/finish-registration.ts:30-84 -->

## Settings and limits

- At most 25 live passkeys per person; a ceremony lasts 5 minutes.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/actions/finish-passkey-registration.ts:21-55, packages/module-auth/src/lib/finish-registration.ts:30-84 -->

## Where to go next

- [Sign in with a passkey](sign-in-with-a-passkey.md): the new passkey signs the person in.
- [Link a passkey profile](link-a-passkey-profile.md): the passkey takes the profile id.
- [List passkeys](list-passkeys.md): the person reads their passkeys.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
