# Start a passkey registration

<!-- page: template=flow-page/1 head=a1eff492 -->

A recently signed-in person asks for the options a browser needs to create a passkey; the options are shown once.

<!-- src: packages/module-auth/src/actions/start-passkey-registration.ts:19-35, packages/module-auth/src/lib/start-registration-ceremony.ts:53-124 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Remove a passkey](remove-a-passkey.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls auth.startPasskeyRegistration"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Signed in with a session?"}
  S4{"Was the person signed in recently?"}
  S5{"Is a relying party set?"}
  S6{"Fewer than 25 live passkeys?"}
  S7["Draw challenge, store the ceremony"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: auth.reauthentication_required 403"])
  E4(["E4: auth.passkeys_not_configured 403"])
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
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> E6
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

| End | Result                           | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                         |
| --- | -------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                         | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                              |
| E2  | `core.forbidden`                 | The caller is not a person signed in with a session.                       | 403, with the session-only reason for a person of another resolver.                                                               | [passkey-access.test.ts](../../test/passkey-access.test.ts): "refuses anonymous, another resolver and an operator both actions, and writes nothing"               |
| E3  | `auth.reauthentication_required` | The session was not authenticated within `reauthenticateWithinMinutes`.    | 403: "Confirm your password or sign in again to change a credential."                                                             | [passkey-access.test.ts](../../test/passkey-access.test.ts): "asks a session older than ten minutes to reauthenticate and lets one exactly ten minutes old start" |
| E4  | `auth.passkeys_not_configured`   | The tenant has no relying party.                                           | 403: "Passkeys are not set up for this tenant."                                                                                   | [passkey-access.test.ts](../../test/passkey-access.test.ts): "refuses every start without a relying party"                                                        |
| E5  | `auth.too_many_records`          | The person already holds 25 live passkeys.                                 | 409: "This subject has too many sessions or links to change in one step."                                                         | [passkey-ceremony.test.ts](../../test/passkey-ceremony.test.ts): "refuses a credential id registered before, also a revoked one, and the 26th live passkey"       |
| E6  | `ok`                             | Every check passes.                                                        | 200 with `ceremonyId` and `options`, the creation options for the browser, shown once.                                            | [passkey-registration.test.ts](../../test/passkey-registration.test.ts): "answers creation options without user names and shows them once"                        |

<!-- src: packages/module-auth/src/actions/start-passkey-registration.ts:19-35, packages/module-auth/src/lib/start-registration-ceremony.ts:53-124, packages/module-auth/test/passkey-access.test.ts:39, packages/module-auth/test/passkey-access.test.ts:67, packages/module-auth/test/passkey-access.test.ts:95, packages/module-auth/test/passkey-registration.test.ts:176, packages/module-auth/test/passkey-ceremony.test.ts:213 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** The rules `signedIn` and `sessionOnly` admit only a person signed in with a session of this module.
- **S4** A session authenticated exactly `reauthenticateWithinMinutes` ago still passes.
- **S5** The relying party is the one row per tenant that `auth.setRelyingParty` writes.
- **S6** Live passkeys of the person are counted; 25 is the most one person holds.
- **S7** A 5-minute ceremony is stored. A first passkey draws its user handle from `handleNonce` and a random value; each further passkey reuses it. Held passkeys are excluded.

<!-- src: packages/module-auth/src/actions/start-passkey-registration.ts:19-35, packages/module-auth/src/lib/start-registration-ceremony.ts:53-124 -->

## Settings and limits

- `reauthenticateWithinMinutes`: setting, integer from `1`, default `10`; how recent a sign-in must be.
- `ceremonyStartsPerMinute`: setting, integer from `1`, default `60`; registration starts per tenant per minute.
- At most 25 live passkeys per person; a ceremony lasts 5 minutes.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/actions/start-passkey-registration.ts:19-35, packages/module-auth/src/lib/start-registration-ceremony.ts:53-124 -->

## Where to go next

- [Finish a passkey registration](finish-a-passkey-registration.md): the browser returns its answer.
- [Set a relying party](set-a-relying-party.md): the operator sets the party first.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
