# Register a profile

<!-- page: template=flow-page/1 head=a1eff492 -->

With the Accounts module in the app, every sign-up creates its profile in the same unit.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/register-profile.ts:6-28 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Sign up](sign-up.md).

## Diagram

```mermaid
flowchart TD
  START(["A sign-up stores a credential"])
  S1{"Does the credential have an identifier?"}
  S2["Invoke accounts.register as the system"]
  S3{"Does the address already have a profile?"}
  E1(["E1: nothing to do"])
  E2(["E2: auth.identifier_taken 409"])
  E3(["E3: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"yes"| E2
  S3 -->|"no"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3 neutral
  class E2 err
```

## Endings

| End | Result                  | When                                                                                         | The caller receives                                                                             | Proved by                                                                                                                                          |
| --- | ----------------------- | -------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `nothing to do`         | The signed-up credential holds no identifier.                                                | No profile is registered; the sign-up goes on.                                                  | `packages/module-auth/src/conditional/when-accounts/reactions/register-profile.ts:16-17`                                                           |
| E2  | `auth.identifier_taken` | The address already has a profile, so `accounts.register` fails with `accounts.email_taken`. | 409: "This identifier already has a password."; the sign-up unit fails.                         | [with-accounts.test.ts](../../test/with-accounts.test.ts): "without a display name the profile carries the identifier; a taken address is refused" |
| E3  | `done`                  | The profile is created.                                                                      | The profile exists in the sign-up's unit; its display name is the given one, or the identifier. | [with-accounts.test.ts](../../test/with-accounts.test.ts): "sign-up creates the profile and links it: the profile id is the subject"               |

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/register-profile.ts:15-27, packages/module-auth/src/lib/register-error-map.ts:10-12, packages/module-auth/src/errors/identifier-taken.ts:3-5, packages/module-auth/test/with-accounts.test.ts:57, packages/module-auth/test/with-accounts.test.ts:34 -->

## Steps

- **S1** The reaction `registerProfile` runs inline on `auth.credential.signedUp`, in the unit of the sign-up.
- **S2** The profile is never looked at first: `accounts.register` decides, so its gate answers the same for every address. The display name is the given one, or the identifier.
- **S3** The error map turns `accounts.email_taken` into `auth.identifier_taken`, the answer of an address that is taken.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/register-profile.ts:15-27, packages/module-auth/src/lib/register-error-map.ts:10-12 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/register-profile.ts:12-28 -->

## Where to go next

- [Link a profile](link-a-profile.md): the new profile is linked to the credential.
- [Sign up](sign-up.md): the call that starts this reaction.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
