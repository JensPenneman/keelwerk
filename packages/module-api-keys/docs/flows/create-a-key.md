# Create a key

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person issues an API key that acts as them; the secret appears once, in the answer.

<!-- src: packages/module-api-keys/src/actions/create.ts:22-37, packages/module-api-keys/src/actions/create.ts:59-78 -->

Reached from: [API keys module flows](README.md), [@keelwerk/module-api-keys](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls api-keys.create"])
  S1[["Common steps of an action call"]]
  S2{"Common steps pass?"}
  S3{"Read-only key deny applies?"}
  S4{"Rule signedIn allows the caller?"}
  S5{"Scopes hold read or write?"}
  S6{"Expiry absent or after now?"}
  S7{"Expiry absent or within maxLifetimeDays?"}
  S8{"Fewer than 100 unrevoked keys?"}
  S9["Issue the key, store the row"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.forbidden 403"])
  E4(["E4: core.validation 422"])
  E5(["E5: core.validation 422"])
  E6(["E6: core.validation 422"])
  E7(["E7: core.conflict 409"])
  E8(["E8: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 -->|"no"| E7
  S8 -->|"yes"| S9
  S9 --> E8
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E8 ok
  class E2,E3,E4,E5,E6,E7 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result            | When                                                                                    | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                     |
| --- | ----------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`          | Shared endings of every action call: a common step refuses the call first.              | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                                          |
| E2  | `core.forbidden`  | The caller is a key without the write scope; the rule `api-keys.readOnlyKey` denies it. | 403: "This API key has the read scope only."                                                                                      | [with-auth.test.ts](../../test/with-auth.test.ts): "the key resolves at the host and reads, and a key creates no key"                                                                                                                                                                                         |
| E3  | `core.forbidden`  | The caller is a key with the write scope; no allow rule holds.                          | 403: `The caller is not allowed to do "api-keys.create".`                                                                         | [alone.test.ts](../../test/alone.test.ts): "a key creates no key"                                                                                                                                                                                                                                             |
| E4  | `core.validation` | `scopes` holds neither `read` nor `write`.                                              | 422: "A key holds the read scope or the write scope."                                                                             | [alone.test.ts](../../test/alone.test.ts): "an expiry that is not in the future is a validation error"                                                                                                                                                                                                        |
| E5  | `core.validation` | `expiresAt` is given and is not after now.                                              | 422 with an issue on `expiresAt`: "The expiry must lie in the future."                                                            | [alone.test.ts](../../test/alone.test.ts): "an expiry that is not in the future is a validation error"; [max-lifetime.test.ts](../../test/max-lifetime.test.ts): "a past expiry is still a validation error on expiresAt"                                                                                     |
| E6  | `core.validation` | `expiresAt` lies more than `maxLifetimeDays` days ahead.                                | 422 with an issue on `expiresAt`: "The expiry may lie at most N days ahead.", N the value of `maxLifetimeDays`.                   | [max-lifetime.test.ts](../../test/max-lifetime.test.ts): "an expiry exactly 366 days ahead is accepted and one second more is a validation error on expiresAt"; [max-lifetime.test.ts](../../test/max-lifetime.test.ts): "a backend configured with 30 days gives 30 days and refuses 30 days and one second" |
| E7  | `core.conflict`   | The person already holds 100 or more unrevoked keys; expired keys count.                | 409: "A person holds at most 100 keys; revoke one first."                                                                         | [deactivation.test.ts](../../test/deactivation.test.ts): "a person holds at most a hundred unrevoked keys, and a revoked one frees a place"                                                                                                                                                                   |
| E8  | `ok`              | Every check passes.                                                                     | 200 with `id`, `key`, `publicId` and `expiresAt`; `key` is shown only in this answer.                                             | [alone.test.ts](../../test/alone.test.ts): "create answers the key once: kwk format, a replay is conflict, the receipt holds no secret"; [secrecy.test.ts](../../test/secrecy.test.ts): "after create no row, event, receipt, ledger line, job or log line holds the key"                                     |

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/authorization/evaluate-gate.ts:94-113, packages/core/src/authorization/forbidden-error.ts:18, packages/module-api-keys/src/policies/read-only-key.ts:6-10, packages/module-api-keys/src/policies/create/signed-in.ts:6-10, packages/module-api-keys/src/lib/normalized-scopes.ts:5-11, packages/module-api-keys/src/actions/create.ts:11-13, packages/module-api-keys/src/actions/create.ts:39-55, packages/module-api-keys/src/actions/create.ts:59-78, packages/module-api-keys/test/with-auth.test.ts:151, packages/module-api-keys/test/alone.test.ts:30, packages/module-api-keys/test/alone.test.ts:94, packages/module-api-keys/test/alone.test.ts:161, packages/module-api-keys/test/max-lifetime.test.ts:44, packages/module-api-keys/test/max-lifetime.test.ts:58, packages/module-api-keys/test/max-lifetime.test.ts:65, packages/module-api-keys/test/deactivation.test.ts:150, packages/module-api-keys/test/secrecy.test.ts:38 -->

## Steps

- **S1** The common steps of an action call run first; [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) describes them.
- **S2** The common steps refuse bad input before any rule is read, so bad input gets 422, not 403. [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists the other shared endings.
- **S3** The deny rule `api-keys.readOnlyKey` applies to every command of a key without the write scope; its reason is the answer.
- **S4** The allow rule `signedIn` admits a person whose principal did not come from a key. A key with the write scope gets no allow and the default message.
- **S5** The scopes are made distinct and sorted; the list must hold `read` or `write`.
- **S6** A given `expiresAt` must lie after now; a value equal to now is refused.
- **S7** A given `expiresAt` must lie at most `maxLifetimeDays` days ahead. Without one, the key expires that many days after its creation.
- **S8** The person's unrevoked keys (`revokedAt` is empty) are counted; expired keys count too. At 100 or more the call is refused.
- **S9** keelwerk writes one `api-keys.key` row and issues the key `kwk_<publicId>_<secret>`. The row keeps the public id and a verifier, never the secret.

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/module-api-keys/src/policies/read-only-key.ts:6-10, packages/module-api-keys/src/policies/create/signed-in.ts:6-10, packages/core/src/authorization/evaluate-gate.ts:94-113, packages/module-api-keys/src/actions/create.ts:39-57, packages/module-api-keys/src/actions/create.ts:61-71, packages/module-api-keys/src/lib/normalized-scopes.ts:5-11, packages/module-api-keys/src/lib/api-key-prefix.ts:2, packages/core/src/keys/issue-secret.ts:29-30, packages/module-api-keys/src/config.ts:4-9 -->

## Settings and limits

- `maxLifetimeDays`: setting, integer `1` to `3660`, default `366`; the latest expiry, and the expiry of a key created without one.
- At most `100` unrevoked keys per person; expired keys count.

<!-- src: packages/module-api-keys/src/config.ts:4-9, packages/module-api-keys/src/actions/create.ts:7-8, packages/module-api-keys/src/actions/create.ts:41 -->

## Where to go next

- [Present a key](present-a-key.md): a key on a request is resolved to its owner.
- [Revoke a key](revoke-a-key.md): the action `api-keys.key.revoke` ends a key.
- [Use a read-only key](use-a-read-only-key.md): a key without the write scope cannot create a key.
- [API keys module flows](README.md): every flow of this package.
- [@keelwerk/module-api-keys](../../README.md): what the package adds and how to use it.
