# Remove a profile

<!-- page: template=flow-page/1 head=a1eff492 -->

A person removes a saved profile and the credential only it used.

<!-- src: packages/cli/src/commands/profile/profile-remove-command.ts:1-46 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A person runs profile remove"])
  S1{"Profile exists?"}
  S2["Remove the profile"]
  S3{"Another profile uses the credential?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: ok exit 0"])
  E3(["E3: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E3 ok
  class E1 err
```

## Endings

| End | Result        | When                                           | The caller receives                                                 | Proved by                                                                     |
| --- | ------------- | ---------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| E1  | `usage error` | No profile has the name.                       | Exit 2.                                                             | none                                                                          |
| E2  | `ok`          | No remaining profile uses the credential.      | Exit 0 and "Removed profile <name>"; the credential is removed too. | [profiles.test.ts](../../test/profiles.test.ts): "use, list, show and remove" |
| E3  | `ok`          | A remaining profile names the same credential. | Exit 0 and "Removed profile <name>"; the credential stays.          | none                                                                          |

<!-- src: packages/cli/src/commands/profile/profile-remove-command.ts:1-46, packages/cli/test/profiles.test.ts:1-162 -->

## Steps

- **S1** The profiles file is read and the name looked up.
- **S2** The profile goes; the current mark is cleared when it was this one.
- **S3** The credential key is the profile's `credential` member, else its name. A remaining profile counts as a user only when its `credential` member names that key.

<!-- src: packages/cli/src/commands/profile/profile-remove-command.ts:1-46 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/profile/profile-remove-command.ts:1-46 -->

## Where to go next

- [Add a profile](add-a-profile.md): saves a profile.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
