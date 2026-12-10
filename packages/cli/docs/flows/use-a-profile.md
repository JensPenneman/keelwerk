# Use a profile

<!-- page: template=flow-page/1 head=a1eff492 -->

A person makes a saved profile the current one.

<!-- src: packages/cli/src/commands/profile/profile-use-command.ts:1-29 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A person runs profile use"])
  S1{"Profile exists?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result        | When                     | The caller receives                   | Proved by                                                                     |
| --- | ------------- | ------------------------ | ------------------------------------- | ----------------------------------------------------------------------------- |
| E1  | `usage error` | No profile has the name. | Exit 2.                               | [profiles.test.ts](../../test/profiles.test.ts): "use, list, show and remove" |
| E2  | `ok`          | The profile exists.      | Exit 0 and "Current profile: <name>". | [profiles.test.ts](../../test/profiles.test.ts): "use, list, show and remove" |

<!-- src: packages/cli/src/commands/profile/profile-use-command.ts:1-29, packages/cli/test/profiles.test.ts:1-162 -->

## Steps

- **S1** The profiles file is read and the name looked up.

<!-- src: packages/cli/src/commands/profile/profile-use-command.ts:1-29 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/profile/profile-use-command.ts:1-29 -->

## Where to go next

- [Add a profile](add-a-profile.md): saves a profile.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
