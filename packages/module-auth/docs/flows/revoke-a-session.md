# Revoke a session

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person ends one of their own sessions.

<!-- src: packages/module-auth/src/actions/session/revoke.ts:5-12 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Log out](log-out.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls auth.session.revoke"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Signed in with a session?"}
  S4{"Is it a session of the person?"}
  S5{"Is the session still unrevoked?"}
  S6["Set revokedAt to now"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.not_found 404"])
  E4(["E4: ok 200"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 --> E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E4,E5 ok
  class E2,E3 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result           | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                             |
| --- | ---------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`         | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                  |
| E2  | `core.forbidden` | The caller is not a person signed in with a session.                       | 403, with the session-only reason for a person of another resolver; an anonymous caller is answered 401 by the common steps.      | [session-only.test.ts](../../test/session-only.test.ts): "a principal of another resolver is refused every command that changes how its owner signs in, with one reason"                                                                                                              |
| E3  | `core.not_found` | The session belongs to another subject or does not exist.                  | 404; the answer says the session does not exist.                                                                                  | [sessions.test.ts](../../test/sessions.test.ts): "a user revokes one of their own sessions, and nobody else's"                                                                                                                                                                        |
| E4  | `ok`             | The session is already revoked.                                            | 200; nothing is written and the session stays as it is.                                                                           | none                                                                                                                                                                                                                                                                                  |
| E5  | `ok`             | The session was unrevoked.                                                 | 200; the session is revoked and its token stops working.                                                                          | [sessions.test.ts](../../test/sessions.test.ts): "a user revokes one of their own sessions, and nobody else's"; [session-only.test.ts](../../test/session-only.test.ts): "ada's session still revokes a session and a credential, changes the password, reauthenticates and logs out" |

<!-- src: packages/module-auth/src/actions/session/revoke.ts:6-12, packages/module-auth/src/policies/session/self-sessions.ts:5-10, packages/module-auth/src/policies/session/session-only.ts:8-14, packages/module-auth/test/session-only.test.ts:24, packages/module-auth/test/sessions.test.ts:76, packages/module-auth/test/session-only.test.ts:55 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1.
- **S3** The rule `sessionOnly` denies a person whose principal reference does not name this module's session resolver.
- **S4** The rule `selfSessions` allows a person to read and revoke the sessions whose `subject` is theirs. The session is selected through that rule, so another person's session is not found.
- **S5** A session with `revokedAt` set is left as it is.
- **S6** `revokedAt` is set to now. The session is not live, so its token is refused on its next request.

<!-- src: packages/module-auth/src/actions/session/revoke.ts:6-12, packages/module-auth/src/policies/session/self-sessions.ts:5-10, packages/module-auth/src/policies/session/session-only.ts:8-14 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-auth/src/actions/session/revoke.ts:5-12 -->

## Where to go next

- [Log out](log-out.md): a person ends the session they hold.
- [Resolve a session](resolve-a-session.md): a revoked session is refused.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
