# Request a password reset

<!-- page: template=flow-page/1 head=a1eff492 -->

A visitor asks for a reset link; the answer is the same for every identifier, and a timer delivers the link off the request.

<!-- src: packages/module-auth/src/actions/request-password-reset.ts:15-39 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A visitor calls auth.requestPasswordReset"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3["Look up the password credential"]
  S4["Set the delivery timer"]
  E1(["E1: shared"])
  E2(["E2: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 --> E2
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E2 ok
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result   | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                        |
| --- | -------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared` | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                                             |
| E2  | `ok`     | Always, once the common steps pass, whether or not the identifier exists.  | 200 with `accepted` set to true. The answer never carries the token.                                                              | [reset-flow.test.ts](../../test/reset-flow.test.ts): "a known identifier stores one token and an unknown one none, with the same answer"; [abuse-credentials.test.ts](../../test/abuse-credentials.test.ts): "a reset request answers the same for a known and an unknown identifier, however often it is asked" |

<!-- src: packages/module-auth/src/actions/request-password-reset.ts:15-39, packages/module-auth/test/reset-flow.test.ts:101, packages/module-auth/test/abuse-credentials.test.ts:79 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** The credential is looked up and an id is drawn. For an unknown identifier the id is a decoy, so both cases make the same calls on the store.
- **S4** One timer per credential, keyed `passwordReset:<id>`, runs `auth.deliverPasswordReset` at once. The request stores and delivers nothing itself.

<!-- src: packages/module-auth/src/actions/request-password-reset.ts:15-39 -->

## Settings and limits

- `addressAttemptsPerMinute`: setting, integer from `1`, default `10`; attempts per minute per remote address.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/actions/request-password-reset.ts:15-39 -->

## Where to go next

- [Deliver a password reset](deliver-a-password-reset.md): the timer issues and delivers the link.
- [Issue a reset link](issue-a-reset-link.md): an operator takes the link without delivery.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
