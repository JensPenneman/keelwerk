# Resolve a session from a reference

<!-- page: template=flow-page/1 head=a1eff492 -->

Queued work and open streams hold no token, so the session resolver judges the stored reference alone and answers a person or nothing.

<!-- src: packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:115-134 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Resolve a session](resolve-a-session.md).

## Diagram

```mermaid
flowchart TD
  START(["A job holds a session reference"])
  S1["Load the session by id"]
  S2{"Does the credential id match the row?"}
  S3["Load the credential"]
  S4{"Is the session live?"}
  E1(["E1: passed on"])
  E2(["E2: passed on"])
  E3(["E3: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E3 neutral
```

## Endings

| End | Result      | When                                                                                      | The caller receives                                                                                                                                | Proved by                                                                                                                                                                                                                                                                                        |
| --- | ----------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `passed on` | The session row is missing, or the reference names another credential than the row holds. | The resolver answers nothing; the job or the stream is not resolved.                                                                               | [session-from-ref.test.ts](../../test/session-from-ref.test.ts): "a reference whose credential is not the session row's answers null"; [session-from-ref.test.ts](../../test/session-from-ref.test.ts): "a session that stands for no person answers null"                                       |
| E2  | `passed on` | The credential is missing or revoked, the session is revoked, or either expiry has come.  | The resolver answers nothing; the job or the stream is not resolved.                                                                               | [session-from-ref.test.ts](../../test/session-from-ref.test.ts): "a session that stands for no person answers null"; [session-from-ref.test.ts](../../test/session-from-ref.test.ts): "an idle or an absolute expiry at this instant answers null"                                               |
| E3  | `continues` | The session is live and its credential matches.                                           | The resolver answers the person of the session, with a cache entry dropped by the session, the credential and the profile; no timer and no cookie. | [session-from-ref.test.ts](../../test/session-from-ref.test.ts): "a live session answers the principal of the sign-in, with the cache dropped by its rows and by the profile"; [session-from-ref.test.ts](../../test/session-from-ref.test.ts): "a live session answers no effect and no cookie" |

<!-- src: packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:118-134, packages/module-auth/src/lib/is-live-session.ts:2-18, packages/module-auth/test/session-from-ref.test.ts:118, packages/module-auth/test/session-from-ref.test.ts:106, packages/module-auth/test/session-from-ref.test.ts:113, packages/module-auth/test/session-from-ref.test.ts:85, packages/module-auth/test/session-from-ref.test.ts:124 -->

## Steps

- **S1** The reference holds the resolver, the session id and the credential id. The session sets no transport, so the transport is not looked at.
- **S2** A reused session id is told apart by the credential id the reference carries.
- **S3** The credential is read by the id the session row holds.
- **S4** A live session is not revoked, has a live credential and both expiries ahead. A revoked or expired session stops queued work and open streams here. Nothing is extended.

<!-- src: packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:115-134, packages/module-auth/src/lib/is-live-session.ts:2-18 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:118-134 -->

## Where to go next

- [Resolve a session](resolve-a-session.md): the same resolver, for a request that holds a token.
- [Revoke sessions](revoke-sessions.md): revoked sessions stop here.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
