# Extend a session

<!-- page: template=flow-page/1 head=a1eff492 -->

A timer moves the idle expiry of a live session forward from the instant of the request that asked for it.

<!-- src: packages/module-auth/src/actions/extend-session.ts:6-43 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Resolve a session](resolve-a-session.md).

## Diagram

```mermaid
flowchart TD
  START(["A timer runs auth.extendSession"])
  S1{"Is a person's call allowed?"}
  S2{"Does the input carry seenAt?"}
  S3{"Does a person name another session?"}
  S4{"Does the session exist?"}
  S5{"Is the session live?"}
  S6{"Is seenAt after lastSeenAt?"}
  S7["Write lastSeenAt and idleExpiresAt"]
  E1(["E1: core.forbidden 403"])
  E2(["E2: no write"])
  E3(["E3: no write"])
  E4(["E4: no write"])
  E5(["E5: no write"])
  E6(["E6: no write"])
  E7(["E7: succeeded"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"no"| E6
  S6 -->|"yes"| S7
  S7 --> E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3,E4,E5,E6,E7 neutral
  class E1 err
```

## Endings

| End | Result           | When                                                                   | The caller receives                                                                 | Proved by                                                                                                                                                                                                                                                                                                |
| --- | ---------------- | ---------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.forbidden` | A person calls it and is not signed in with a session.                 | 403, with the session-only reason for a person of another resolver.                 | [session-only.test.ts](../../test/session-only.test.ts): "a principal of another resolver is refused every command that changes how its owner signs in, with one reason"                                                                                                                                 |
| E2  | `no write`       | The input carries no `seenAt`.                                         | Nothing is written; a timer job succeeds.                                           | `packages/module-auth/src/actions/extend-session.ts:22`                                                                                                                                                                                                                                                  |
| E3  | `no write`       | A person names a session that is not the one they hold.                | Nothing is written; the extension of another person's session is never made.        | `packages/module-auth/src/actions/extend-session.ts:23-25`                                                                                                                                                                                                                                               |
| E4  | `no write`       | No session has the given id.                                           | Nothing is written; a timer job succeeds.                                           | `packages/module-auth/src/actions/extend-session.ts:26-27`                                                                                                                                                                                                                                               |
| E5  | `no write`       | The session or its credential is revoked, or either expiry has passed. | Nothing is written; a timer job succeeds.                                           | [sliding-session.test.ts](../../test/sliding-session.test.ts): "the extension job of a session revoked before it runs succeeds having decided nothing"                                                                                                                                                   |
| E6  | `no write`       | `seenAt`, capped at now, is not after the stored `lastSeenAt`.         | Nothing is written; neither value moves backwards.                                  | [sliding-session.test.ts](../../test/sliding-session.test.ts): "a job never moves the idle expiry or lastSeenAt backwards"                                                                                                                                                                               |
| E7  | `succeeded`      | The session is live and `seenAt` is after `lastSeenAt`.                | No HTTP answer; the session holds the new `lastSeenAt` and a newer `idleExpiresAt`. | [sliding-session.test.ts](../../test/sliding-session.test.ts): "a session used after five minutes slides its idle expiry when the job runs"; [sliding-session.test.ts](../../test/sliding-session.test.ts): "a job that runs late extends from the request it was queued for, not from the time it runs" |

<!-- src: packages/module-auth/src/actions/extend-session.ts:21-43, packages/module-auth/src/policies/extend-session/session-only.ts:7-12, packages/module-auth/src/lib/is-live-session.ts:2-18, packages/module-auth/test/session-only.test.ts:24, packages/module-auth/test/sliding-session.test.ts:207, packages/module-auth/test/sliding-session.test.ts:74, packages/module-auth/test/sliding-session.test.ts:187, packages/module-auth/test/sliding-session.test.ts:31, packages/module-auth/test/sliding-session.test.ts:132, packages/module-auth/src/actions/extend-session.ts:22 -->

## Steps

- **S1** A person who calls the command directly meets the rules `signedIn` and `sessionOnly`. The module's own timer runs it as a service.
- **S2** The session resolver sets the timer with `seenAt`, the instant of the request. A row without it extends nothing.
- **S3** A person extends only the session they hold.
- **S4** The session is read by its id.
- **S5** The session is live when neither it nor its credential is revoked and both expiries lie ahead.
- **S6** The instant used is `seenAt`, or now when `seenAt` lies ahead of now. A late job never grants more idle time than the request earned.
- **S7** `idleExpiresAt` becomes the instant plus `sessionIdleMinutes`, capped by the absolute expiry, and never moves back.

<!-- src: packages/module-auth/src/actions/extend-session.ts:21-43, packages/module-auth/src/lib/idle-expiry.ts:2-9, packages/module-auth/src/lib/session-extension-key.ts:8-10 -->

## Settings and limits

- `sessionIdleMinutes`: setting, integer from `5`, default `720`; the idle period an extension grants.
- An extension is asked at most every 5 minutes per session, as one keyed timer.

<!-- src: packages/module-auth/src/config.ts:10, packages/module-auth/src/lib/extension-interval-minutes.ts:2, packages/module-auth/src/lib/session-extension-key.ts:8-10 -->

## Where to go next

- [Resolve a session](resolve-a-session.md): the request that sets the timer.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
