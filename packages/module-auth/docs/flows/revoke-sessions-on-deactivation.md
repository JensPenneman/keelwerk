# Revoke sessions on deactivation

<!-- page: template=flow-page/1 head=a1eff492 -->

With the Accounts module in the app, deactivating a profile revokes all its credentials and sessions in jobs, a page at a time.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/revoke-on-deactivation.ts:8-18, packages/module-auth/src/actions/revoke-subject.ts:15-52, packages/module-auth/src/actions/revoke-sessions.ts:14-47 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A profile is deactivated"])
  S1["Start revokeSubject as a job"]
  S2["Revoke live credentials page by page"]
  S3["Set the revokeSessions timer"]
  S4["Revoke up to 200 live sessions"]
  S5{"Was the page full?"}
  E1(["E1: succeeded"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 -->|"yes"| S3
  S5 -->|"no"| E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
```

## Endings

| End | Result      | When                                               | The caller receives                                                    | Proved by                                                                                                                                                                                                                                                                                          |
| --- | ----------- | -------------------------------------------------- | ---------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `succeeded` | A page of fewer than 200 live sessions is revoked. | No HTTP answer; every credential and session of the person is revoked. | [with-accounts.test.ts](../../test/with-accounts.test.ts): "deactivating a profile revokes its credentials and its sessions in the jobs that follow"; [revoke-subject.test.ts](../../test/revoke-subject.test.ts): "a deactivation revokes more live sessions and credentials than one page holds" |

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/revoke-on-deactivation.ts:8-18, packages/module-auth/src/actions/revoke-subject.ts:15-52, packages/module-auth/src/actions/revoke-sessions.ts:14-47, packages/module-auth/test/with-accounts.test.ts:128, packages/module-auth/test/revoke-subject.test.ts:12 -->

## Steps

- **S1** The reaction `revokeOnDeactivation` runs inline on `accounts.profile.deactivated` and queues the internal command with the deactivation reason, or "profile deactivated". The deactivating unit writes no auth row.
- **S2** Pages of 1000 credentials, ordered by id, until a short page. Each gets a `revoked` event. The person is refused from the deactivation on, by the Accounts module.
- **S3** One timer per subject, keyed `revokeSessions:<subject>`, runs the internal command `auth.revokeSessions` as the module itself.
- **S4** Sessions of a revoked credential are already dead; the pages tidy the rows. A full page of 200 sets the timer again.
- **S5** A short page ends the job.

<!-- src: packages/module-auth/src/conditional/when-accounts/reactions/revoke-on-deactivation.ts:8-18, packages/module-auth/src/actions/revoke-subject.ts:15-52, packages/module-auth/src/actions/revoke-sessions.ts:14-47 -->

## Settings and limits

- At most 1000 credentials per page in `auth.revokeSubject`; at most 200 sessions per page in `auth.revokeSessions`.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/conditional/when-accounts/reactions/revoke-on-deactivation.ts:8-18, packages/module-auth/src/actions/revoke-subject.ts:15-52, packages/module-auth/src/actions/revoke-sessions.ts:14-47 -->

## Where to go next

- [Resolve a session](resolve-a-session.md): a revoked session is refused.
- [Revoke sessions](revoke-sessions.md): the page-by-page revocation of sessions.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
