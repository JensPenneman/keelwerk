# Ask who is calling

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person learns their own subject and, with the Accounts module, the display name of their profile.

<!-- src: packages/module-auth/src/actions/whoami.ts:4-16 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Log in](log-in.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls auth.whoami"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Is the caller a person?"}
  S4{"Does the subject name a profile row?"}
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: ok 200"])
  E4(["E4: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| E4
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E3,E4 ok
  class E2 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result           | When                                                                                        | The caller receives                                                                                                               | Proved by                                                                                                                            |
| --- | ---------------- | ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `shared`         | Shared endings of every action call: a common step refuses the call first.                  | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                 |
| E2  | `core.forbidden` | The caller is an operator or a service, not a person.                                       | 403; an anonymous caller is answered 401 by the common steps.                                                                     | none                                                                                                                                 |
| E3  | `ok`             | The Accounts module is in the app and the subject names an existing profile.                | 200 with `subject` and `displayName` of the profile.                                                                              | none                                                                                                                                 |
| E4  | `ok`             | The Accounts module is absent, the subject names no profile, or the profile row is missing. | 200 with `subject` only.                                                                                                          | [alone.test.ts](../../test/alone.test.ts): "an authenticated call passes through the session resolver by cookie and by bearer token" |

<!-- src: packages/module-auth/src/actions/whoami.ts:8-15, packages/module-auth/src/policies/whoami/signed-in.ts:5, packages/module-auth/test/alone.test.ts:72 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1.
- **S3** The rule `signedIn` allows a person of any resolver, whatever resolver named the caller.
- **S4** The subject is read as a profile id; the profile is loaded only when the Accounts module is present.

<!-- src: packages/module-auth/src/actions/whoami.ts:9-15, packages/module-auth/src/policies/whoami/signed-in.ts:5 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-auth/src/actions/whoami.ts:5-16 -->

## Where to go next

- [Resolve a session](resolve-a-session.md): how the caller became a person.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
