# Sync an identifier

<!-- page: template=flow-page/1 head=a1eff492 -->

With the Accounts module in the app, the login identifier of a profile's password credentials follows the profile's e-mail address.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/sync-identifier.ts:8-22 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Log in](log-in.md).

## Diagram

```mermaid
flowchart TD
  START(["A profile changes its address"])
  S1["Read the live password credentials"]
  S2{"Are there fewer than 100?"}
  S3{"Does any identifier differ?"}
  S4["Set the identifier to the address"]
  E1(["E1: auth.too_many_records 409"])
  E2(["E2: nothing to do"])
  E3(["E3: done"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3 neutral
  class E1 err
```

## Endings

| End | Result                  | When                                                     | The caller receives                                                                           | Proved by                                                                                                           |
| --- | ----------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| E1  | `auth.too_many_records` | The profile holds 100 or more live password credentials. | 409: "This subject has too many sessions or links to change in one step."; the unit fails.    | `packages/module-auth/src/conditional/when-accounts/reactions/sync-identifier.ts:17`                                |
| E2  | `nothing to do`         | Every identifier already equals the address.             | Nothing is written.                                                                           | `packages/module-auth/src/conditional/when-accounts/reactions/sync-identifier.ts:18-19`                             |
| E3  | `done`                  | At least one identifier differs.                         | Each differing credential holds the new address as its identifier, so the next login uses it. | [with-accounts.test.ts](../../test/with-accounts.test.ts): "a changed profile address becomes the login identifier" |

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/sync-identifier.ts:12-21, packages/module-auth/test/with-accounts.test.ts:209 -->

## Steps

- **S1** The reaction `syncIdentifier` runs inline on `accounts.profile.changed`, in the unit of the change. It reads credentials of kind `password` with an empty `revokedAt` and the profile's id.
- **S2** A full page of 100 refuses the unit, so no credential keeps the old address.
- **S3** Credentials whose identifier already equals the address are skipped.
- **S4** The identifier of each remaining credential becomes the e-mail address of the profile.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/sync-identifier.ts:12-21 -->

## Settings and limits

- At most 100 live password credentials per profile in this step.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/sync-identifier.ts:6, packages/module-auth/src/conditional/when-accounts/reactions/sync-identifier.ts:17 -->

## Where to go next

- [Log in](log-in.md): the login that uses the identifier.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
