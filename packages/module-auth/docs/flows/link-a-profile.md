# Link a profile

<!-- page: template=flow-page/1 head=a1eff492 -->

With the Accounts module in the app, the credential of a sign-up is linked to its new profile, and the profile id becomes its subject.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/link-profile.ts:9-62 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Sign up](sign-up.md), [Register a profile](register-a-profile.md).

## Diagram

```mermaid
flowchart TD
  START(["A sign-up creates a profile"])
  S1{"Does the event have a cause?"}
  S2{"Does a pending credential hold the address?"}
  S3["Read the sessions of that subject"]
  S4{"Are there fewer than 1000 sessions?"}
  S5["Link the credential and sessions"]
  E1(["E1: nothing to do"])
  E2(["E2: nothing to do"])
  E3(["E3: auth.too_many_records 409"])
  E4(["E4: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E4 neutral
  class E3 err
```

## Endings

| End | Result                  | When                                                                                | The caller receives                                                                                                          | Proved by                                                                                                                            |
| --- | ----------------------- | ----------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `nothing to do`         | The profile has no cause among the events: a person or an operator created it.      | Nothing is linked.                                                                                                           | `packages/module-auth/src/conditional/when-accounts/reactions/link-profile.ts:27`                                                    |
| E2  | `nothing to do`         | No live password credential with that address is unlinked and marked `linkPending`. | Nothing is linked.                                                                                                           | `packages/module-auth/src/conditional/when-accounts/reactions/link-profile.ts:28-37`                                                 |
| E3  | `auth.too_many_records` | The credential's subject holds 1000 or more sessions.                               | 409: "This subject has too many sessions or links to change in one step."; the unit fails.                                   | `packages/module-auth/src/conditional/when-accounts/reactions/link-profile.ts:43-45`                                                 |
| E4  | `done`                  | A pending credential holds the address.                                             | The credential carries `profileId`, the profile id as its subject, and `linkPending` false; its sessions follow the subject. | [with-accounts.test.ts](../../test/with-accounts.test.ts): "sign-up creates the profile and links it: the profile id is the subject" |

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/link-profile.ts:25-61, packages/module-auth/test/with-accounts.test.ts:34 -->

## Steps

- **S1** The reaction `linkProfile` runs inline on `accounts.profile.created`. A profile made by a command of its own has no cause among the events.
- **S2** Only a credential that a sign-up marked `linkPending` is claimed, while it holds no profile. A registration from another module never claims an older credential.
- **S3** The sessions are read a page of 1000 at a time.
- **S4** A full page refuses the unit, so no session keeps the old subject.
- **S5** The credential and each session take the profile id as `subject`; personal values follow the new subject.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/link-profile.ts:9-61, packages/module-auth/src/lib/subject-of-profile.ts:4-6 -->

## Settings and limits

- At most 1000 sessions per subject in this step.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/link-profile.ts:7, packages/module-auth/src/conditional/when-accounts/reactions/link-profile.ts:43-45 -->

## Where to go next

- [Register a profile](register-a-profile.md): the reaction that creates the profile.
- [Sign up](sign-up.md): the call that starts both reactions.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
