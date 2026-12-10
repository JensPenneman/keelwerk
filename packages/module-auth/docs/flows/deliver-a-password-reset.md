# Deliver a password reset

<!-- page: template=flow-page/1 head=a1eff492 -->

The module itself issues a one-time reset token for a password credential and hands it to every reset delivery part.

<!-- src: packages/module-auth/src/actions/deliver-password-reset.ts:22-60, packages/module-auth/src/extension-points/reset-delivery.ts:17-23 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Request a password reset](request-a-password-reset.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A timer runs auth.deliverPasswordReset"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Is the caller the module itself?"}
  S4{"Live password with an identifier?"}
  S5{"Is the hourly cap reached?"}
  S6["Retire old links, issue a token"]
  S7["Hand the token to delivery parts"]
  E1(["E1: shared"])
  E2(["E2: core.not_implemented 501"])
  E3(["E3: no write"])
  E4(["E4: no write"])
  E5(["E5: succeeded"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"yes"| E4
  S5 -->|"no"| S6
  S6 --> S7
  S7 --> E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3,E4 neutral
  class E5 ok
  class E2 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                 | When                                                                         | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                          |
| --- | ---------------------- | ---------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`               | Shared endings of every action call: a common step refuses the call first.   | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                               |
| E2  | `core.not_implemented` | A person or an operator, not the module itself, calls this internal command. | 501, as for an action the app does not have.                                                                                      | [service-only.test.ts](../../test/service-only.test.ts): "%s answers like an unknown action, anonymous or signed in, whatever the input, and writes nothing"                                                                       |
| E3  | `no write`             | The credential is missing, revoked, not a password, or has no identifier.    | No HTTP answer; nothing is stored or delivered.                                                                                   | [reset-job.test.ts](../../test/reset-job.test.ts): "the job of an unknown identifier stores and delivers nothing"                                                                                                                  |
| E4  | `no write`             | The credential already got `resetRequestsPerHour` links in the last hour.    | No HTTP answer; nothing is stored or delivered.                                                                                   | [reset-job.test.ts](../../test/reset-job.test.ts): "the request after the cap answers as always and delivers nothing, until the hour has passed"                                                                                   |
| E5  | `succeeded`            | The token is issued and handed over.                                         | No HTTP answer; a reset token row is stored and each delivery part gets the message.                                              | [reset-job.test.ts](../../test/reset-job.test.ts): "the token is delivered when the job runs, not in the request"; [reset-job.test.ts](../../test/reset-job.test.ts): "an older link no longer works after a newer one was issued" |

<!-- src: packages/module-auth/src/actions/deliver-password-reset.ts:22-60, packages/module-auth/src/extension-points/reset-delivery.ts:17-23, packages/module-auth/test/service-only.test.ts:41, packages/module-auth/test/reset-job.test.ts:61, packages/module-auth/test/reset-job.test.ts:106, packages/module-auth/test/reset-job.test.ts:48, packages/module-auth/test/reset-job.test.ts:82 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** The command is internal and runs as the module's own service principal; no outside caller reaches it.
- **S4** The credential is loaded by id. A decoy id from the request finds no credential.
- **S5** Tokens that expire after one hour ago plus 30 minutes are the ones issued in the last hour; they are counted up to the cap.
- **S6** Unused tokens of the credential are marked used, so a newer link retires the older ones. A token lives 30 minutes.
- **S7** Each filler of the extension point `resetDelivery` returns the effects that deliver the message. With no filler the token is issued and nothing is delivered.

<!-- src: packages/module-auth/src/actions/deliver-password-reset.ts:22-60, packages/module-auth/src/extension-points/reset-delivery.ts:17-23 -->

## Settings and limits

- `resetRequestsPerHour`: setting, integer from `1`, default `3`; links delivered per credential per hour.
- A reset token lives 30 minutes.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/actions/deliver-password-reset.ts:22-60, packages/module-auth/src/extension-points/reset-delivery.ts:17-23 -->

## Where to go next

- [Reset a password](reset-a-password.md): the person uses the link.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
