# Show a profile

<!-- page: template=flow-page/1 head=a1eff492 -->

A person shows one profile, by name or the current one; the token is never printed.

<!-- src: packages/cli/src/commands/profile/profile-show-command.ts:1-40 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A person runs profile show"])
  S1{"A profile is chosen?"}
  S2{"Profile exists?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
```

## Endings

| End | Result        | When                                        | The caller receives                                                                     | Proved by                                                                     |
| --- | ------------- | ------------------------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| E1  | `usage error` | No name is given and no profile is current. | Exit 2 and "There is no current profile."                                               | `packages/cli/src/commands/profile/profile-show-command.ts:27-30`             |
| E2  | `usage error` | No profile has the name.                    | Exit 2 and the name.                                                                    | `packages/cli/src/commands/profile/profile-show-command.ts:27-30`             |
| E3  | `ok`          | The profile exists.                         | Exit 0 and name, current mark, URL, backend, tenant and whether a credential is stored. | [profiles.test.ts](../../test/profiles.test.ts): "use, list, show and remove" |

<!-- src: packages/cli/src/commands/profile/profile-show-command.ts:1-40, packages/cli/test/profiles.test.ts:1-162, packages/cli/src/commands/profile/profile-show-command.ts:33-38 -->

## Steps

- **S1** The profile is the given name, or the current profile.
- **S2** The file is read and the name looked up.

<!-- src: packages/cli/src/commands/profile/profile-show-command.ts:1-40 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/profile/profile-show-command.ts:1-40 -->

## Where to go next

- [Use a profile](use-a-profile.md): makes it current.
- [List profiles](list-profiles.md): shows every stored profile.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
