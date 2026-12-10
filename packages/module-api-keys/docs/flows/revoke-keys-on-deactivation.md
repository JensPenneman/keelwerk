# Revoke keys on deactivation

<!-- page: template=flow-page/1 head=a1eff492 -->

When the Accounts module deactivates a profile, the job `api-keys.revokeSubject` revokes every live key of that person.

<!-- src: packages/module-api-keys/src/conditional/when-accounts/reactions/revoke-on-deactivation.ts:10-18, packages/module-api-keys/src/actions/revoke-subject.ts:6-36 -->

Reached from: [API keys module flows](README.md), [@keelwerk/module-api-keys](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A profile is deactivated"])
  S1["Reaction enqueues the revocation job"]
  S2["Job loads the person's live keys"]
  S3{"Attempt fails?"}
  S4{"Retryable error and attempts left?"}
  S5{"Person holds a live key?"}
  S6["Job sets revokedAt on each key"]
  E1(["E1: succeeded"])
  E2(["E2: no write"])
  E3(["E3: retry"])
  E4(["E4: failed"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 -->|"yes"| E3
  S4 -->|"no"| E4
  S5 -->|"yes"| S6
  S5 -->|"no"| E2
  S6 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E2,E3 neutral
  class E1 ok
  class E4 err
```

## Endings

| End | Result      | When                                                                                                | The caller receives                                                                                       | Proved by                                                                                                                                |
| --- | ----------- | --------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `succeeded` | The person holds live keys, and the job revokes every one.                                          | No HTTP answer; the job stores `revokedAt` on each live key in one unit.                                  | [deactivation.test.ts](../../test/deactivation.test.ts): "a person with more keys than a page holds cannot hold back their deactivation" |
| E2  | `no write`  | The person holds no live key.                                                                       | No HTTP answer; the job writes nothing.                                                                   | none                                                                                                                                     |
| E3  | `retry`     | An attempt fails with `unavailable`, `rate_limited` or a retryable `conflict`, and attempts remain. | No HTTP answer; the next attempt is scheduled after a delay that doubles from 1 second, up to 10 minutes. | none                                                                                                                                     |
| E4  | `failed`    | An attempt fails with any other error, or the 3 attempts are used.                                  | No HTTP answer; the job has no dead letter target, so its history keeps the error a caller would see.     | none                                                                                                                                     |

<!-- src: packages/module-api-keys/src/actions/revoke-subject.ts:16-35, packages/core/src/worker/job-outcome-of-error.ts:11-21, packages/core/src/worker/job-outcome-of-error.ts:42, packages/core/src/worker/job-outcome-of-error.ts:49-55, packages/core/src/worker/retry-delay.ts:5, packages/core/src/worker/retry-delay.ts:12-13, packages/core/src/jobs/default-job-retry.ts:2-4, packages/core/src/worker/run-action-job.ts:33-36, packages/module-api-keys/test/deactivation.test.ts:133 -->

## Steps

- **S1** The reaction `revokeOnDeactivation`, mounted when the Accounts module is in the app, enqueues `api-keys.revokeSubject` in its unit, with the profile id as `subject` and a `reason`, default `profile deactivated`.
- **S2** The job runs as `api-keys.system` and reads the person's keys whose `revokedAt` is empty, 1000 a page by ascending id. Expired keys count too.
- **S3** A failed attempt has no caller and no HTTP status. The job keeps the error a caller would see.
- **S4** The job is retried only for `unavailable`, `rate_limited` or a retryable `conflict`, at most 3 attempts in all. Delays are drawn with full jitter.
- **S5** A person with no live key gives an empty list of writes.
- **S6** The job sets `revokedAt` on each live key and reads no `reason`. Until it has run, [Present a key](present-a-key.md) refuses the owner's requests.

<!-- src: packages/module-api-keys/src/conditional/when-accounts/reactions/revoke-on-deactivation.ts:10-21, packages/module-api-keys/src/conditional/when-accounts/condition.ts:5, packages/module-api-keys/src/actions/revoke-subject.ts:4, packages/module-api-keys/src/actions/revoke-subject.ts:6-9, packages/module-api-keys/src/actions/revoke-subject.ts:16-35, packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:22-29, packages/core/src/worker/job-outcome-of-error.ts:11-21, packages/core/src/worker/job-outcome-of-error.ts:41, packages/core/src/worker/retry-delay.ts:13, packages/core/src/jobs/default-job-retry.ts:2-4, packages/module-api-keys/test/deactivation.test.ts:30, packages/module-api-keys/test/deactivation.test.ts:68-71 -->

## Settings and limits

- At most `1000` keys read per page by the revocation job; further pages follow while a page is full.
- At most `3` attempts for the job; retry delays double from `1` second up to `10` minutes.

<!-- src: packages/module-api-keys/src/actions/revoke-subject.ts:4, packages/module-api-keys/src/actions/revoke-subject.ts:32-34, packages/core/src/jobs/default-job-retry.ts:2-4, packages/core/src/worker/retry-delay.ts:5, packages/core/src/worker/retry-delay.ts:12-13 -->

## Where to go next

- [Present a key](present-a-key.md): where a key of the deactivated person is refused.
- [Revoke a key](revoke-a-key.md): the same write done by hand for one key.
- [Re-check a stored key](re-check-a-stored-key.md): the key check that refuses a revoked key.
- [API keys module flows](README.md): every flow of this package.
- [@keelwerk/module-api-keys](../../README.md): what the package adds and how to use it.
