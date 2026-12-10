# Limit attempts

<!-- page: template=flow-page/1 head=a1eff492 -->

Before a call runs, the module asks the kernel to charge rate-limit buckets for its address, its identifier and its ceremony.

<!-- src: packages/module-auth/src/contributions/to-core/fills/invocation-middleware.ts:119-157 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Reauthenticate](reauthenticate.md).

## Diagram

```mermaid
flowchart TD
  START(["An action call is admitted"])
  S1{"Is the action in the limited list?"}
  S2["Charge the address bucket on admit"]
  S3{"Is it a person's passkey registration start?"}
  S4["Charge the tenant ceremony-starts bucket"]
  S5["Name the failure bucket"]
  E1(["E1: continues"])
  E2(["E2: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> S5
  S5 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E2 neutral
```

## Endings

| End | Result      | When                                             | The caller receives                                                                                                                                                                    | Proved by                                                                                                                                                                                                                                                                                                   |
| --- | ----------- | ------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `continues` | The action is not one of the 13 limited actions. | No bucket is charged; the call goes on to the next common step.                                                                                                                        | `packages/module-auth/src/contributions/to-core/fills/invocation-middleware.ts:133-134`                                                                                                                                                                                                                     |
| E2  | `continues` | The action is one of the limited actions.        | The kernel charges the address bucket at admission, and the failure bucket only if the call fails with a declared error; an empty bucket answers `core.rate_limited`, a shared ending. | [passkey-sign-in-limits.test.ts](../../test/passkey-sign-in-limits.test.ts): "ten calls a minute per address: the eleventh is limited, another address passes"; [abuse-credentials.test.ts](../../test/abuse-credentials.test.ts): "changePassword shares the per-subject failure bucket of reauthenticate" |

<!-- src: packages/module-auth/src/contributions/to-core/fills/invocation-middleware.ts:18-32, packages/module-auth/src/contributions/to-core/fills/invocation-middleware.ts:127-157, packages/module-auth/test/passkey-sign-in-limits.test.ts:23, packages/module-auth/test/abuse-credentials.test.ts:20 -->

## Steps

- **S1** The limited actions are `auth.signUp`, `auth.login`, `auth.reauthenticate`, `accounts.profile.changePassword`, `auth.requestPasswordReset`, `auth.resetPassword`, the two passkey registration actions, the two passkey sign-in actions and the three link actions.
- **S2** The address bucket is keyed by the remote address. A carrier without a connection shares one bucket. The kernel keys buckets by an HMAC, so no plain address is stored.
- **S3** A passkey registration start by a signed-in person also pays one token of the tenant's `ceremony-starts` bucket. Every other start pays the address bucket only.
- **S4** The bucket refills at `ceremonyStartsPerMinute` a minute.
- **S5** The failure bucket is the identifier, the person for `reauthenticate` and `changePassword` with a current password, or the token's public id. A refused passkey finish burns its ceremony.

<!-- src: packages/module-auth/src/contributions/to-core/fills/invocation-middleware.ts:18-32, packages/module-auth/src/contributions/to-core/fills/invocation-middleware.ts:61-117, packages/module-auth/src/contributions/to-core/fills/invocation-middleware.ts:139-153 -->

## Settings and limits

- `addressAttemptsPerMinute`: setting, integer from `1`, default `10`; calls per minute per remote address.
- `ceremonyStartsPerMinute`: setting, integer from `1`, default `60`; registration starts per minute per tenant.
- `identifierFailedAttempts`: setting, integer from `1`, default `5`; failures allowed within the window.
- `identifierFailureWindowMinutes`: setting, integer from `1`, default `15`; the window of those failures.

<!-- src: packages/module-auth/src/config.ts:24-29 -->

## Where to go next

- [Reauthenticate](reauthenticate.md): a wrong password is charged to the person.
- [Start a passkey sign-in](start-a-passkey-sign-in.md): a start pays the address bucket.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
