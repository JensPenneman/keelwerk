# Revoke sessions

<!-- page: template=flow-page/1 head=a1eff492 -->

The module revokes the live sessions of one subject, 200 at a time, and sets itself again until a short page.

<!-- src: packages/module-auth/src/actions/revoke-sessions.ts:4-47 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Revoke sessions on deactivation](revoke-sessions-on-deactivation.md).

## Diagram

```mermaid
flowchart TD
  START(["A timer runs auth.revokeSessions"])
  S1{"Is the caller the module itself?"}
  S2["Read up to 200 live sessions"]
  S3{"Did the page hold any session?"}
  S4["Revoke every session of the page"]
  S5{"Was the page full?"}
  S6["Set the keyed timer again"]
  E1(["E1: core.not_implemented 501"])
  E2(["E2: no write"])
  E3(["E3: succeeded"])
  E4(["E4: succeeded"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3,E4 neutral
  class E1 err
```

## Endings

| End | Result                 | When                                             | The caller receives                                                            | Proved by                                                                                                                                                    |
| --- | ---------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `core.not_implemented` | Any other caller, signed in or not, asks for it. | 501, as for an action that does not exist; nothing is written.                 | [service-only.test.ts](../../test/service-only.test.ts): "%s answers like an unknown action, anonymous or signed in, whatever the input, and writes nothing" |
| E2  | `no write`             | The subject has no live session.                 | No HTTP answer; nothing is written.                                            | `packages/module-auth/src/actions/revoke-sessions.ts:22-32`                                                                                                  |
| E3  | `succeeded`            | The page holds fewer than 200 live sessions.     | No HTTP answer; every session of the page has `revokedAt` set.                 | [revoke-subject.test.ts](../../test/revoke-subject.test.ts): "a deactivation revokes more live sessions and credentials than one page holds"                 |
| E4  | `succeeded`            | The page holds 200 live sessions.                | No HTTP answer; the page is revoked and the same timer runs the command again. | [revoke-subject.test.ts](../../test/revoke-subject.test.ts): "a deactivation revokes more live sessions and credentials than one page holds"                 |

<!-- src: packages/module-auth/src/actions/revoke-sessions.ts:14-46, packages/module-auth/test/service-only.test.ts:42, packages/module-auth/test/revoke-subject.test.ts:12 -->

## Steps

- **S1** The command is internal and declared for the principal kind `service`: it runs as the module's own service principal, so no outside caller reaches it.
- **S2** Sessions of the subject with an empty `revokedAt` and an absolute expiry ahead, ordered by id. The rows revoked before leave the query, so every page starts from the beginning.
- **S3** An empty page writes nothing.
- **S4** Each session gets `revokedAt` set to the instant of the unit. Sessions of a revoked credential are already dead, so the pages tidy the rows.
- **S5** A page of fewer than 200 ends the job.
- **S6** The timer key is `revokeSessions:<subject>`, so one timer exists per subject. It runs the command at once, by reference.

<!-- src: packages/module-auth/src/actions/revoke-sessions.ts:14-46 -->

## Settings and limits

- At most 200 sessions per page.

<!-- src: packages/module-auth/src/actions/revoke-sessions.ts:5 -->

## Where to go next

- [Revoke sessions on deactivation](revoke-sessions-on-deactivation.md): the flow that starts this timer.
- [Resolve a session](resolve-a-session.md): a revoked session is refused.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
