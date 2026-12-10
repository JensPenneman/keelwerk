# Resolve the profile

<!-- page: template=flow-page/1 head=a1eff492 -->

A command that needs a connection learns where it points: a socket, a stored profile, the project or nothing.

<!-- src: packages/cli/src/context/resolve-profile.ts:18-70 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Run the command line](run-the-command-line.md).

## Diagram

```mermaid
flowchart TD
  START(["A command needs a connection"])
  S1{"The flag --socket is given?"}
  S2{"Profiles file is valid?"}
  S3{"A profile is named or current?"}
  S4{"The profile exists?"}
  S5{"The profile URL is a unix URL?"}
  S6{"Credentials file is valid?"}
  S7{"A deployment file is found?"}
  E1(["E1: ok"])
  E2(["E2: usage error exit 2"])
  E3(["E3: usage error exit 2"])
  E4(["E4: ok"])
  E5(["E5: usage error exit 2"])
  E6(["E6: ok"])
  E7(["E7: ok"])
  E8(["E8: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S7
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| E6
  S7 -->|"yes"| E7
  S7 -->|"no"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E4,E6,E7,E8 ok
  class E2,E3,E5 err
```

## Endings

| End | Result        | When                                                  | The caller receives                                                                                 | Proved by                                                                                                                                                |
| --- | ------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`          | `--socket` names a socket.                            | A socket profile with no name and no file read; a relative path is joined to the working directory. | [profiles.test.ts](../../test/profiles.test.ts): "--socket needs no profile file"                                                                        |
| E2  | `usage error` | `profiles.json` is not valid.                         | Exit 2 and the message of the profiles file.                                                        | `packages/cli/src/context/profiles-file.ts:36-40`                                                                                                        |
| E3  | `usage error` | The wanted name is in no stored profile.              | Exit 2 and "Unknown profile" with the name and the hint "Add it with: keelwerk profile add".        | `packages/cli/src/context/resolve-profile.ts:41-43`                                                                                                      |
| E4  | `ok`          | The profile URL starts with `unix:`.                  | A socket profile with the path of the URL and no token.                                             | [profiles.test.ts](../../test/profiles.test.ts): "flags beat the profile; KEELWERK_PROFILE beats the file; KEELWERK_TOKEN beats the credential"          |
| E5  | `usage error` | `credentials.json` is not valid JSON.                 | Exit 2 and "credentials.json is not valid JSON."                                                    | `packages/cli/src/context/credentials-file.ts:8-11`                                                                                                      |
| E6  | `ok`          | The profile has a remote URL.                         | A remote profile with the URL and the token, when one is found.                                     | [profiles.test.ts](../../test/profiles.test.ts): "the current profile, with its credential and selectors"                                                |
| E7  | `ok`          | No profile is wanted and a deployment file is found.  | A project profile with the path of the file.                                                        | [profiles.test.ts](../../test/profiles.test.ts): "--config, then KEELWERK_CONFIG, then keelwerk.config.ts in an ancestor, then .launchway/deployment.ts" |
| E8  | `ok`          | No profile is wanted and no deployment file is found. | A profile of kind `none`; opening a connection from it is refused.                                  | [profiles.test.ts](../../test/profiles.test.ts): "no profile and no project is \"none\""                                                                 |

<!-- src: packages/cli/src/context/resolve-profile.ts:26-70, packages/cli/src/context/profiles-file.ts:31-51, packages/cli/src/context/credentials-file.ts:5-25, packages/cli/test/profiles.test.ts:102-153, packages/cli/src/context/resolve-profile.ts:26-35, packages/cli/src/context/resolve-profile.ts:44-52, packages/cli/src/context/resolve-profile.ts:54-64, packages/cli/src/context/resolve-profile.ts:66-69, packages/cli/src/context/find-deployment-file.ts:20-39, packages/cli/src/context/resolve-profile.ts:67-68 -->

## Steps

- **S1** `--socket` wins over everything else. The profile has the URL `unix://` and the path.
- **S2** The profiles file is read once for the rest of the flow; an absent file holds no profiles.
- **S3** The wanted name is `--profile`, else `KEELWERK_PROFILE`, else the `current` of the file. An empty name counts as none.
- **S4** The name is looked up in the file.
- **S5** A `unix:` URL gives a socket profile; its path is the decoded path of the URL.
- **S6** `KEELWERK_TOKEN` wins when it is not empty; else the stored credential, found under the profile's `credential` key or its name.
- **S7** The deployment file is `--config`, else `KEELWERK_CONFIG`, else the nearest `keelwerk.config.ts` or `.launchway/deployment.ts` in the working directory or an ancestor.

For every ending except E2, E3 and E5, `--backend` and `--tenant` beat the backend and tenant of the stored profile.

<!-- src: packages/cli/src/context/resolve-profile.ts:9-16, packages/cli/src/context/resolve-profile.ts:26-70, packages/cli/src/context/find-deployment-file.ts:20-39 -->

## Settings and limits

- `KEELWERK_PROFILE`: environment variable, the profile name used when `--profile` is absent.
- `KEELWERK_TOKEN`: environment variable, the token used in place of a stored credential.
- `KEELWERK_CONFIG`: environment variable, the deployment file used when `--config` is absent.

<!-- src: packages/cli/src/context/resolve-profile.ts:38-57, packages/cli/src/context/find-deployment-file.ts:24 -->

## Where to go next

- [Open a connection](open-a-connection.md): opens the link the profile names.
- [Add a profile](add-a-profile.md): stores a profile.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
