# Present a key

<!-- page: template=flow-page/1 head=a1eff492 -->

A request carries an API key; the resolver accepts it as its owner or refuses it with one answer, and sets up to two timers.

<!-- src: packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:43-93 -->

Reached from: [API keys module flows](README.md), [@keelwerk/module-api-keys](../../README.md), [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md).

## Diagram

```mermaid
flowchart TD
  START(["A request carries an API key"])
  S1{"Bearer token present?"}
  S2{"Token of key format with prefix kwk?"}
  S3{"Key outside a tenant?"}
  S4{"Key verified, live, in tenant, on transport?"}
  S5{"Owner's profile still active?"}
  S6{"Last use due or pin retired?"}
  S7["Set the due timers"]
  E1(["E1: passed on"])
  E2(["E2: passed on"])
  E3(["E3: core.unauthenticated 401"])
  E4(["E4: core.unauthenticated 401"])
  E5(["E5: core.unauthenticated 401"])
  E6(["E6: continues"])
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
  S6 -->|"yes"| S7
  S6 -->|"no"| E6
  S7 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2,E6 neutral
  class E3,E4,E5 err
```

## Endings

| End | Result                 | When                                                                                     | The caller receives                                                                                                                  | Proved by                                                                                                                                                                                                                                                                                                                             |
| --- | ---------------------- | ---------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `passed on`            | No token on the carrier and no `Authorization: Bearer` header.                           | The next resolver judges; with none accepting and no bearer, the request is anonymous.                                               | [key-resolver.test.ts](../../test/key-resolver.test.ts): "a token of another prefix or format is left to the next resolver"                                                                                                                                                                                                           |
| E2  | `passed on`            | Token of another prefix or format, such as `sess_...`.                                   | The next resolver judges; with none accepting and a bearer present, 401 `core.unauthenticated`: "The credentials were not accepted." | [key-resolver.test.ts](../../test/key-resolver.test.ts): "a token of another prefix or format is left to the next resolver"                                                                                                                                                                                                           |
| E3  | `core.unauthenticated` | A key on a scope that is not a tenant, refused before any load.                          | 401 "The API key was not accepted."                                                                                                  | [key-resolver.test.ts](../../test/key-resolver.test.ts): "a key outside a tenant is refused before any load"                                                                                                                                                                                                                          |
| E4  | `core.unauthenticated` | Key unknown, of another tenant, wrong secret, revoked, expired, or on another transport. | 401 "The API key was not accepted."; the same answer for every case.                                                                 | [alone.test.ts](../../test/alone.test.ts): "an unknown, revoked, expired or other-tenant key gets one refusal"; [key-resolver.test.ts](../../test/key-resolver.test.ts): "every presented key costs one load and one verify, found or not"                                                                                            |
| E5  | `core.unauthenticated` | Key accepted, but the owner's accounts profile is deactivated.                           | 401 "The credentials were not accepted."                                                                                             | [deactivation.test.ts](../../test/deactivation.test.ts): "the work of the owner that starts after the deactivation fails unauthenticated while the revocation jobs are held"; [deactivation.test.ts](../../test/deactivation.test.ts): "a command admitted before the deactivation commits after it, and the next request is refused" |
| E6  | `continues`            | Key accepted as its owner and the profile is active.                                     | No answer is sent. The principal is the key's owner, with the key's scopes as claims; the call goes on.                              | [key-resolver.test.ts](../../test/key-resolver.test.ts): "the key is read from the Authorization header too"                                                                                                                                                                                                                          |

<!-- src: packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:44-63, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:88-92, packages/module-api-keys/src/lib/key-refused.ts:4-5, packages/core/src/invoker/stages/credentials-refused.ts:9-10, packages/core/src/invoker/stages/resolve-principal.ts:125-127, packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:22-29, packages/module-api-keys/src/lib/key-principal.ts:23-50, packages/module-api-keys/test/key-resolver.test.ts:194, packages/module-api-keys/test/key-resolver.test.ts:180, packages/module-api-keys/test/key-resolver.test.ts:138, packages/module-api-keys/test/key-resolver.test.ts:209, packages/module-api-keys/test/alone.test.ts:117, packages/module-api-keys/test/deactivation.test.ts:30, packages/module-api-keys/test/deactivation.test.ts:115 -->

## Steps

- **S1** A bearer token comes from the carrier's `token` or an `Authorization: Bearer` header. Without one, or with a `Basic` header, the result is `passed on`.
- **S2** The token must have the form `<prefix>_<publicId>_<secret>` with prefix `kwk`; any other token is `passed on`.
- **S3** A scope that is not a tenant is refused before any load. A key of another tenant loads, finds no row and is refused at S4.
- **S4** The key is loaded by its public id and its secret verified: one load and one verify, whether the key exists or not.
- **S5** The Accounts module's principal enricher refuses a key whose owner's accounts profile is deactivated. It runs after the resolver.
- **S6** A pin is the API version a key's row stores. Last use is due when never recorded or an hour old. A retired pin has a target version.
- **S7** Timers run after `open`: `recordUse` records last use; `repinKey` moves the pin to its target, which is served at once.

<!-- src: packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:44-93, packages/module-api-keys/src/lib/presented-key.ts:3-7, packages/core/src/keys/parse-token.ts:1, packages/module-api-keys/src/lib/api-key-prefix.ts:2, packages/core/src/keys/absent-verifier.ts:8, packages/core/src/invoker/stages/resolve-principal.ts:117, packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:22-29, packages/module-api-keys/src/lib/last-use-due.ts:1-12, packages/core/src/invoker/edge/run-principal-resolvers.ts:66-67, packages/module-api-keys/src/actions/record-use.ts:10-25, packages/module-api-keys/src/actions/repin-key.ts:9-21 -->

## Settings and limits

- At most `1` last-use write per key each hour; a fixed interval, not a setting.

<!-- src: packages/module-api-keys/src/lib/last-use-due.ts:1, packages/module-api-keys/src/lib/last-use-due.ts:8-11 -->

## Where to go next

- [Resolve the principal of an app call](../../../../docs/concepts/resolve-the-principal-of-an-app-call.md): the step of every call that runs this resolver.
- [Record last use and re-pin](record-last-use-and-re-pin.md): the two timers this flow sets.
- [Re-check a stored key](re-check-a-stored-key.md): re-resolution of a key's stored reference on a later check.
- [Use a read-only key](use-a-read-only-key.md): how a read-only key passes this resolver's checks.
- [API keys module flows](README.md): every flow of this package.
- [@keelwerk/module-api-keys](../../README.md): what the package adds and how to use it.
