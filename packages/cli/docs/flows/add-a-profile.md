# Add a profile

<!-- page: template=flow-page/1 head=a1eff492 -->

A person saves a named connection to a deployment, with an optional backend, tenant and token, and may make it the current profile.

<!-- src: packages/cli/src/commands/profile/profile-add-command.ts:1-73, packages/cli/src/context/profile-url-problem.ts:1-28, packages/cli/src/context/profiles-file.ts:1-72 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A person runs profile add"])
  S1{"URL is accepted?"}
  S2{"Profiles file is readable?"}
  S3["Write the profile"]
  S4{"Token from standard input?"}
  S5{"Token is not empty?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: ok exit 0"])
  E4(["E4: usage error exit 2"])
  E5(["E5: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3,E5 ok
  class E1,E2,E4 err
```

## Endings

| End | Result        | When                                                                                                             | The caller receives                        | Proved by                                                                                                                                                           |
| --- | ------------- | ---------------------------------------------------------------------------------------------------------------- | ------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | The URL is invalid, has another scheme, or is `http://` to a non-loopback host.                                  | Exit 2 and the reason; nothing is written. | [profiles.test.ts](../../test/profiles.test.ts): "profile add refuses http:// to a non-loopback host (exit 2) and writes nothing"                                   |
| E2  | `usage error` | The profiles file is not valid JSON, is not an object, or holds a profile that is not an object or has no `url`. | Exit 2 and the reason.                     | `packages/cli/src/context/profiles-file.ts:13-18`; `packages/cli/src/context/profiles-file.ts:36-40`; `packages/cli/src/commands/profile/profile-add-command.ts:51` |
| E3  | `ok`          | `--token-stdin` is not given.                                                                                    | Exit 0 and "Saved profile <name>".         | [profiles.test.ts](../../test/profiles.test.ts): "profile add writes both files with mode 0600 and makes the first profile current"                                 |
| E4  | `usage error` | `--token-stdin` is given and standard input is empty.                                                            | Exit 2; the profile is already written.    | `packages/cli/src/commands/profile/profile-add-command.ts:64-67`                                                                                                    |
| E5  | `ok`          | A token is read and stored.                                                                                      | Exit 0 and "Saved profile <name>".         | [operator-socket.test.ts](../../test/operator-socket.test.ts): "a token issued over the socket works in a remote profile at the operator host"                      |

<!-- src: packages/cli/src/commands/profile/profile-add-command.ts:1-73, packages/cli/src/context/profile-url-problem.ts:1-28, packages/cli/src/context/profiles-file.ts:1-72, packages/cli/src/context/credentials-file.ts:1-49, packages/cli/test/profiles.test.ts:1-162, packages/cli/test/operator-socket.test.ts:1-299, packages/cli/src/context/profile-url-problem.ts:12-27, packages/cli/src/commands/profile/profile-add-command.ts:46-49, packages/cli/src/commands/profile/profile-add-command.ts:63, packages/cli/src/commands/profile/profile-add-command.ts:68-71, packages/cli/src/commands/profile/profile-add-command.ts:71 -->

## Steps

- **S1** Accepted are `https://`, `unix://<socket path>`, and `http://` for loopback hosts only (`localhost`, `::1`, `127.0.0.0/8`).
- **S2** A profiles file with bad JSON, a profile that is not an object, or a profile without a `url` is a usage error.
- **S3** The profile is `{url, backend?, tenant?}`. It becomes current when `--use` is given or when it is the first profile. A profile of the same name is replaced.
- **S4** With `--token-stdin` the token is read from standard input and trimmed.
- **S5** The profile of the previous step stays written. A non-empty token is stored under the profile name in the credentials file, mode 0600.

<!-- src: packages/cli/src/commands/profile/profile-add-command.ts:1-73, packages/cli/src/context/profile-url-problem.ts:1-28, packages/cli/src/context/profiles-file.ts:1-72, packages/cli/src/context/credentials-file.ts:1-49 -->

## Settings and limits

- `profiles.json` and `credentials.json` have mode 0600 and live in `keelwerk` under `XDG_CONFIG_HOME`, or under `.config` in the home folder.

<!-- src: packages/cli/src/commands/profile/profile-add-command.ts:1-73, packages/cli/src/context/profile-url-problem.ts:1-28, packages/cli/src/context/profiles-file.ts:1-72, packages/cli/src/context/credentials-file.ts:1-49 -->

## Where to go next

- [Use a profile](use-a-profile.md): makes it current.
- [Sign in](sign-in.md): stores a credential for it.
- [List profiles](list-profiles.md): shows every stored profile.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
