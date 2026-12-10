# Link a passkey profile

<!-- page: template=flow-page/1 head=a1eff492 -->

With the Accounts module in the app, a new passkey carries the profile id of its subject, so a deactivated profile loses it.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/link-passkey-profile.ts:5-23 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Finish a passkey registration](finish-a-passkey-registration.md), [Finish a link registration](finish-a-link-registration.md).

## Diagram

```mermaid
flowchart TD
  START(["A passkey credential is created"])
  S1{"Is it a passkey without profileId?"}
  S2{"Does a profile have that id?"}
  S3{"Is the credential row found?"}
  S4["Set profileId on the passkey"]
  E1(["E1: nothing to do"])
  E2(["E2: nothing to do"])
  E3(["E3: nothing to do"])
  E4(["E4: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3,E4 neutral
```

## Endings

| End | Result          | When                                                                                  | The caller receives                                   | Proved by                                                                                                                                                               |
| --- | --------------- | ------------------------------------------------------------------------------------- | ----------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do` | The credential is not a passkey, or it already holds a profile id.                    | Nothing is written.                                   | `packages/module-auth/src/conditional/when-accounts/reactions/link-passkey-profile.ts:16`                                                                               |
| E2  | `nothing to do` | No profile has the subject as its id, for example a subject drawn for a passkey link. | The passkey carries no profile id.                    | `packages/module-auth/src/conditional/when-accounts/reactions/link-passkey-profile.ts:18-19`                                                                            |
| E3  | `nothing to do` | The credential row is not found.                                                      | Nothing is written.                                   | `packages/module-auth/src/conditional/when-accounts/reactions/link-passkey-profile.ts:20-21`                                                                            |
| E4  | `done`          | A profile has the subject as its id.                                                  | The passkey carries the profile id, in the same unit. | [passkey-link-accounts.test.ts](../../test/passkey-link-accounts.test.ts): "a link for a profile subject gives a passkey with the profile and a session of the profile" |

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/link-passkey-profile.ts:15-22, packages/module-auth/test/passkey-link-accounts.test.ts:63 -->

## Steps

- **S1** The reaction `linkPasskeyProfile` runs inline on `auth.credential.created`.
- **S2** With the Accounts module the subject of a person who signed in with a session is the id of their profile.
- **S3** The write of a base action has no `profileId`, so the reaction sets it in the same unit.
- **S4** A session of the passkey is then refused once the profile is deactivated.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/link-passkey-profile.ts:5-22 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/link-passkey-profile.ts:12-23 -->

## Where to go next

- [Finish a passkey registration](finish-a-passkey-registration.md): a person adds a passkey.
- [Finish a link registration](finish-a-link-registration.md): a visitor registers by a link.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
