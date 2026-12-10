# List profiles

<!-- page: template=flow-page/1 head=a1eff492 -->

A person lists every stored profile with the current one marked; no token is printed.

<!-- src: packages/cli/src/commands/profile/profile-list-command.ts:6-21 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A person runs profile list"])
  S1{"Profiles file is valid?"}
  S2["Write one row per profile"]
  E1(["E1: usage error exit 2"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result        | When                                                                                                 | The caller receives                                                                                                 | Proved by                                                                                            |
| --- | ------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | `profiles.json` is not JSON, is not an object, or holds a profile that is no object or has no `url`. | Exit 2 and a message that names the profile or the file.                                                            | `packages/cli/src/context/profiles-file.ts:13-18`; `packages/cli/src/context/profiles-file.ts:36-40` |
| E2  | `ok`          | The file is read, or is absent.                                                                      | Exit 0 and one row per profile with `name`, `current`, `url`, `backend` and `tenant`; an absent file gives no rows. | [profiles.test.ts](../../test/profiles.test.ts): "use, list, show and remove"                        |

<!-- src: packages/cli/src/commands/profile/profile-list-command.ts:6-21, packages/cli/src/context/profiles-file.ts:11-51, packages/cli/src/context/profiles-file.ts:64-67, packages/cli/test/profiles.test.ts:67-82 -->

## Steps

- **S1** The file `profiles.json` in the configuration directory is read; an absent file counts as no profiles.
- **S2** The current profile has `*` in `current`; a missing backend or tenant is an empty text. The credential is not read.

<!-- src: packages/cli/src/commands/profile/profile-list-command.ts:9-20, packages/cli/src/context/profiles-file.ts:64-67 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/profile/profile-list-command.ts:6-21 -->

## Where to go next

- [Add a profile](add-a-profile.md): stores a new profile.
- [Show a profile](show-a-profile.md): shows one profile in full.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
