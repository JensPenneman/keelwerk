# Record a login

<!-- page: template=flow-page/1 head=a1eff492 -->

With the Accounts module in the app, the time of a login flows back to the profile as `lastLoginAt`, in a job.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/record-login.ts:5-29 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Log in](log-in.md).

## Diagram

```mermaid
flowchart TD
  START(["A credential records a login"])
  S1{"Does the credential carry a profile id?"}
  S2{"Does the profile exist?"}
  S3{"Is the login newer than lastLoginAt?"}
  S4["Write lastLoginAt on the profile"]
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

| End | Result          | When                                                         | The caller receives                                      | Proved by                                                                                                                                                                                                                                                    |
| --- | --------------- | ------------------------------------------------------------ | -------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `nothing to do` | The credential carries no profile id.                        | No HTTP answer; nothing is written.                      | `packages/module-auth/src/conditional/when-accounts/reactions/record-login.ts:17-18`                                                                                                                                                                         |
| E2  | `nothing to do` | The profile row does not exist.                              | No HTTP answer; nothing is written.                      | `packages/module-auth/src/conditional/when-accounts/reactions/record-login.ts:19-20`                                                                                                                                                                         |
| E3  | `nothing to do` | The profile holds a `lastLoginAt` that is the same or newer. | No HTTP answer; the newer time stays.                    | [record-login.test.ts](../../test/record-login.test.ts): "an older login never overwrites a newer lastLoginAt, whatever order the jobs run in"                                                                                                               |
| E4  | `done`          | The profile has no login time, or an earlier one.            | No HTTP answer; the profile holds the time of the login. | [record-login.test.ts](../../test/record-login.test.ts): "a login sets lastLoginAt through a job, equal to the credential lastUsedAt"; [with-accounts.test.ts](../../test/with-accounts.test.ts): "a login writes lastLoginAt to the profile the user reads" |

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/record-login.ts:13-28, packages/module-auth/test/record-login.test.ts:51, packages/module-auth/test/record-login.test.ts:34, packages/module-auth/test/with-accounts.test.ts:92 -->

## Steps

- **S1** The reaction `recordLogin` runs as a job on `auth.credential.loggedIn`. The session cannot be the cause: its records are transient and reach inline reactions only.
- **S2** The profile is loaded by the credential's `profileId`.
- **S3** The write is guarded and uses the profile it loaded, so its version decides between two jobs at once. Jobs may run in either order; the newer time stays.
- **S4** The profile gets `lastLoginAt` set to the time of the login.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/record-login.ts:5-28, packages/module-auth/src/contributions/to-accounts/contribution.ts:9 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/record-login.ts:13-29 -->

## Where to go next

- [Log in](log-in.md): the call that records the login.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
