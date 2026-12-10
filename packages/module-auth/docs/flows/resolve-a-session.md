# Resolve a session

<!-- page: template=flow-page/1 head=a1eff492 -->

The session resolver turns a session cookie or bearer token into a person, an anonymous caller or a refusal.

<!-- src: packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:23-116, packages/module-auth/src/lib/parse-session-token.ts:1-18, packages/module-auth/src/lib/presented-token.ts:1-27, packages/module-auth/src/lib/is-live-session.ts:1-19 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Log in](log-in.md), [Sign in with a passkey](sign-in-with-a-passkey.md), [Finish a link registration](finish-a-link-registration.md), [Revoke sessions on deactivation](revoke-sessions-on-deactivation.md).

## Diagram

```mermaid
flowchart TD
  START(["A request reaches the session resolver"])
  S1{"Does the request present a token?"}
  S2{"Is the token for another resolver?"}
  S3{"Does a live session match the token?"}
  S4{"Did the token come as a bearer?"}
  S5{"Is an idle extension due?"}
  S6["Set the extension timer"]
  E1(["E1: passed on"])
  E2(["E2: passed on"])
  E3(["E3: core.unauthenticated 401"])
  E4(["E4: continues"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| S4
  S3 -->|"yes"| S5
  S4 -->|"yes"| E3
  S4 -->|"no"| E4
  S5 -->|"yes"| S6
  S5 -->|"no"| E5
  S6 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E4,E5 neutral
  class E3 err
```

## Endings

| End | Result                 | When                                                             | The caller receives                                                                       | Proved by                                                                                                                                                                                                                                                                        |
| --- | ---------------------- | ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed on`            | The request carries no bearer token and no session cookie.       | The next resolver judges; with none accepting, the request is anonymous.                  | `packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:39-41`                                                                                                                                                                                              |
| E2  | `passed on`            | The token has another prefix, or is a malformed bearer token.    | The next resolver judges; with none accepting a bearer token, 401 `core.unauthenticated`. | `packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:42`; `packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:64`                                                                                                               |
| E3  | `core.unauthenticated` | A bearer token names no live session, or carries a wrong secret. | 401: "The session token was not accepted."                                                | [alone.test.ts](../../test/alone.test.ts): "a token with the right public id and a wrong secret is not accepted"; [sessions.test.ts](../../test/sessions.test.ts): "an idle session expires: a cookie turns anonymous, a bearer token is unauthenticated"                        |
| E4  | `continues`            | A cookie names no live session, or is malformed.                 | No answer is sent. The call goes on as an anonymous caller and the cookie is cleared.     | [sessions.test.ts](../../test/sessions.test.ts): "an idle session expires: a cookie turns anonymous, a bearer token is unauthenticated"                                                                                                                                          |
| E5  | `continues`            | The token matches a live session.                                | No answer is sent. The principal is the person of the session; the call goes on.          | [alone.test.ts](../../test/alone.test.ts): "an authenticated call passes through the session resolver by cookie and by bearer token"; [sessions.test.ts](../../test/sessions.test.ts): "the resolver asks for the idle extension at most every five minutes, as one keyed timer" |

<!-- src: packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:23-116, packages/module-auth/src/lib/parse-session-token.ts:1-18, packages/module-auth/src/lib/presented-token.ts:1-27, packages/module-auth/src/lib/is-live-session.ts:1-19, packages/module-auth/test/alone.test.ts:138, packages/module-auth/test/sessions.test.ts:26, packages/module-auth/test/alone.test.ts:72, packages/module-auth/test/sessions.test.ts:42 -->

## Steps

- **S1** A bearer token comes from the carrier or an `Authorization: Bearer` header and wins over the session cookie `__Host-keelwerk_session`.
- **S2** A token with a prefix other than `pss` belongs to another resolver. A malformed bearer token is left to the next resolver; a malformed cookie counts as a stale session.
- **S3** The session is loaded by public id and its secret verified. It is live when neither it nor its credential is revoked and both expiries lie ahead.
- **S4** A refused bearer token fails the call; a refused cookie only makes the call anonymous.
- **S5** An extension is due when the last sighting is more than 5 minutes old.
- **S6** One timer per session runs `auth.extendSession` as the module itself, from the instant of the request; a cookie is set again with the new expiry.

<!-- src: packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:23-116, packages/module-auth/src/lib/parse-session-token.ts:1-18, packages/module-auth/src/lib/presented-token.ts:1-27, packages/module-auth/src/lib/is-live-session.ts:1-19 -->

## Settings and limits

- `sessionIdleMinutes`: setting, integer from `5`, default `720`; the idle lifetime that an extension slides.
- An idle extension is asked at most every 5 minutes per session.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/contributions/to-core/fills/principal-resolvers.ts:23-116, packages/module-auth/src/lib/parse-session-token.ts:1-18, packages/module-auth/src/lib/presented-token.ts:1-27, packages/module-auth/src/lib/is-live-session.ts:1-19 -->

## Where to go next

- [Log in](log-in.md): the call that opens a session.
- [Extend a session](extend-a-session.md): the timer that slides the idle expiry.
- [Resolve a session from a reference](resolve-a-session-from-a-reference.md): a job or a stream holds no token.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
