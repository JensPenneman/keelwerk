# List sign-in methods

<!-- page: template=flow-page/1 head=a1eff492 -->

With the Accounts module in the app, auth answers the sign-in methods of a profile: its live credentials, by kind.

<!-- src: packages/module-auth/src/contributions/to-accounts/fills/identity-providers.ts:8-33 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["Accounts asks for a profile's methods"])
  S1["Read live credentials of profile"]
  S2["Map each to kind and label"]
  E1(["E1: continues"])
  START --> S1
  S1 --> S2
  S2 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
```

## Endings

| End | Result      | When                                      | The caller receives                                                                                                                 | Proved by                                                                                                                                                                                                                                                                             |
| --- | ----------- | ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `continues` | The provider `auth.credentials` is asked. | One entry per live credential: `kind`, `label` set to Password or Passkey, and `createdAt`; never the name a person gave a passkey. | [with-accounts.test.ts](../../test/with-accounts.test.ts): "accounts.identities lists the sign-in methods auth fills in"; [with-accounts.test.ts](../../test/with-accounts.test.ts): "accounts.identities never answers the name a person gave a passkey, not even to another person" |

<!-- src: packages/module-auth/src/contributions/to-accounts/fills/identity-providers.ts:13-32, packages/module-auth/test/with-accounts.test.ts:165, packages/module-auth/test/with-accounts.test.ts:181 -->

## Steps

- **S1** The credentials are read with auth's own authority, by the subject of the profile and an empty `revokedAt`. Only the first 100 are read.
- **S2** The label is the kind alone: a passkey's name is hidden and personal, and `accounts.identities` answers any signed-in person for any profile.

<!-- src: packages/module-auth/src/contributions/to-accounts/fills/identity-providers.ts:8-32 -->

## Settings and limits

- At most 100 credentials per profile in this answer.

<!-- src: packages/module-auth/src/contributions/to-accounts/fills/identity-providers.ts:6, packages/module-auth/src/contributions/to-accounts/fills/identity-providers.ts:21-24 -->

## Where to go next

- [List passkeys](list-passkeys.md): a person reads their own passkeys, with names.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
