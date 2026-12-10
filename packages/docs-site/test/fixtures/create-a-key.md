# Create a key

<!-- page: template=flow-page/1 head=282e7673 -->

A signed-in person issues an API key that acts as them; the secret appears once, in the answer.

<!-- src: packages/module-api-keys/src/actions/create.ts:17-22, packages/module-api-keys/src/actions/create.ts:35-36 -->

Reached from: [API keys module flows](README.md), [@keelwerk/module-api-keys](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls api-keys.create"])
  S1[["Common steps of an action call"]]
  S2{"Input fits the schema?"}
  S3{"Rule signedIn allows the caller?"}
  S4{"Scopes hold read or write?"}
  S5{"Expiry absent or after now?"}
  S6{"Expiry absent or within the lifetime?"}
  S7{"Fewer than 100 unrevoked keys?"}
  S8["Issue the key and store the row"]
  E1(["E1: core.validation 422"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.validation 422"])
  E4(["E4: core.validation 422"])
  E5(["E5: core.validation 422"])
  E6(["E6: core.conflict 409"])
  E7(["E7: ok 200"])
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
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 --> E7
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E7 ok
  class E1,E2,E3,E4,E5,E6 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | `label` is not 1 to 120 characters, or a scope or `apiVersion` breaks its pattern. | 422 with one issue per field. | none |
| E2 | `core.forbidden` | The caller's principal came from an API key. | 403. | [alone.test.ts](../../test/alone.test.ts): "a key creates no key" |
| E3 | `core.validation` | `scopes` holds neither `read` nor `write`. | 422: "A key holds the read scope or the write scope." | [alone.test.ts](../../test/alone.test.ts): "an expiry that is not in the future is a validation error" |
| E4 | `core.validation` | `expiresAt` is given and is not after now. | 422 with an issue on `expiresAt`: "The expiry must lie in the future." | [alone.test.ts](../../test/alone.test.ts): "an expiry that is not in the future is a validation error"; [max-lifetime.test.ts](../../test/max-lifetime.test.ts): "a past expiry is still a validation error on expiresAt" |
| E5 | `core.validation` | `expiresAt` lies more than `maxLifetimeDays` days ahead. | 422 with an issue on `expiresAt`: "The expiry may lie at most 366 days ahead.", with the configured number. | [max-lifetime.test.ts](../../test/max-lifetime.test.ts): "an expiry exactly 366 days ahead is accepted and one second more is a validation error on expiresAt" |
| E6 | `core.conflict` | The person already holds 100 unrevoked keys. | 409: "A person holds at most 100 keys; revoke one first." | [deactivation.test.ts](../../test/deactivation.test.ts): "a person holds at most a hundred unrevoked keys, and a revoked one frees a place" |
| E7 | `ok` | Every check passes. | 200 with `id`, `key`, `publicId`, `expiresAt`; `key` appears in this answer only. | [alone.test.ts](../../test/alone.test.ts): "create answers the key once: kwk format, a replay is conflict, the receipt holds no secret"; [secrecy.test.ts](../../test/secrecy.test.ts): "after create no row, event, receipt, ledger line, job or log line holds the key" |

<!-- src: packages/module-api-keys/src/actions/create.ts:23-28, packages/module-api-keys/src/policies/create/signed-in.ts:6-10, packages/module-api-keys/src/lib/normalized-scopes.ts:5-11, packages/module-api-keys/src/actions/create.ts:42-55, packages/core/src/invoker/stages/validate.ts:31-36, packages/module-api-keys/test/alone.test.ts:94, packages/module-api-keys/test/alone.test.ts:161, packages/module-api-keys/test/max-lifetime.test.ts:44, packages/module-api-keys/test/max-lifetime.test.ts:58, packages/module-api-keys/test/deactivation.test.ts:150, packages/module-api-keys/test/alone.test.ts:30, packages/module-api-keys/test/secrecy.test.ts:38 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The input check: `label` 1 to 120 characters; each scope `read`, `write` or `transport:<id>`; `apiVersion` a date in the form `YYYY-MM-DD`.
- **S3** The rule `api-keys.create.signedIn` allows a person whose principal did not come from a key. Only a person creates keys; an operator or a service cannot.
- **S4** The scopes are made distinct and sorted; a key holds `read` or `write`.
- **S5** A given `expiresAt` must lie after now.
- **S6** A given `expiresAt` lies at most `maxLifetimeDays` days ahead. Without one, the key expires exactly `maxLifetimeDays` days after its creation.
- **S7** The person's unrevoked keys are counted; expired keys count too.
- **S8** keelwerk issues `kwk_<publicId>_<secret>`. The row keeps the public id and a verifier, never the secret.

<!-- src: packages/module-api-keys/src/actions/create.ts:23-28, packages/core/src/invoker/create-invoker.ts:121-128, packages/module-api-keys/src/policies/create/signed-in.ts:6-10, packages/module-api-keys/src/actions/create.ts:36, packages/module-api-keys/src/actions/create.ts:39-57 -->

## Settings and limits

- `maxLifetimeDays`: setting, integer `1` to `3660`, default `366`; the latest expiry, and the expiry of a key created without one.
- At most `100` unrevoked keys per person; expired keys count.

<!-- src: packages/module-api-keys/src/config.ts:9, packages/module-api-keys/src/actions/create.ts:8, packages/module-api-keys/src/actions/create.ts:49-55 -->

## Where to go next

- [Present a key](present-a-key.md): the new key on a request.
- [Revoke a key](revoke-a-key.md): the owner or an operator ends a key.
- [API keys module flows](README.md): every flow of this package.
- [@keelwerk/module-api-keys](../../README.md): what the package adds and how to use it.
