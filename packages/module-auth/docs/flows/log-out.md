# Log out

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person revokes the session they present, and the session cookie is cleared.

<!-- src: packages/module-auth/src/actions/logout.ts:6-16 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Log in](log-in.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls auth.logout"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Signed in with a session?"}
  S4["Revoke the presented session"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> E3
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E3 ok
  class E2 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result           | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                        |
| --- | ---------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`         | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                             |
| E2  | `core.forbidden` | The caller is not a person signed in with a session.                       | 403, with the session-only reason for a person of another resolver; an anonymous caller is answered 401 by the common steps.      | [session-only.test.ts](../../test/session-only.test.ts): "a principal of another resolver is refused every command that changes how its owner signs in, with one reason"                                                                                         |
| E3  | `ok`             | The caller is a person signed in with a session.                           | 200 with no members; the session is revoked and, over HTTP, the session cookie is cleared.                                        | [alone.test.ts](../../test/alone.test.ts): "logout revokes the session: a cookie turns anonymous, a bearer token is unauthenticated"; [alone.test.ts](../../test/alone.test.ts): "the surface carries the cookie and CLI hints, and a revoked cookie is cleared" |

<!-- src: packages/module-auth/src/actions/logout.ts:9-15, packages/module-auth/src/policies/logout/session-only.ts:7-12, packages/module-auth/src/policies/logout/signed-in.ts:5, packages/module-auth/src/lib/session-only-reason.ts:2, packages/module-auth/src/lib/signed-in-by-session.ts:9-11, packages/module-auth/test/session-only.test.ts:24, packages/module-auth/test/alone.test.ts:90, packages/module-auth/test/alone.test.ts:106 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1.
- **S3** The rule `signedIn` allows a person. The rule `sessionOnly` denies a person whose reference does not name this module's session resolver, so an API key never logs out a session.
- **S4** The session id is the `sessionId` of the principal's reference; its `revokedAt` is set to now. Without a session id the command writes nothing. The cookie named `__Host-keelwerk_session` is cleared.

<!-- src: packages/module-auth/src/actions/logout.ts:9-15, packages/module-auth/src/policies/logout/session-only.ts:7-12, packages/module-auth/src/policies/logout/signed-in.ts:5 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-auth/src/actions/logout.ts:6-16 -->

## Where to go next

- [Resolve a session](resolve-a-session.md): a revoked session is refused on its next request.
- [Revoke a session](revoke-a-session.md): a person ends one of their other sessions.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
