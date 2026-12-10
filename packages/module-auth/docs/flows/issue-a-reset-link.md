# Issue a reset link

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator receives a one-time password reset token for an identifier, without any delivery filler.

<!-- src: packages/module-auth/src/actions/issue-reset-link.ts:6-29 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Request a password reset](request-a-password-reset.md), [Reset a password](reset-a-password.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["An operator calls auth.issueResetLink"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Is the caller an operator?"}
  S4{"Does a live password hold the identifier?"}
  S5{"Are fewer than 1000 links open?"}
  S6["Retire old links, store one"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.not_found 404"])
  E4(["E4: auth.too_many_records 409"])
  E5(["E5: ok 200"])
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
  S6 --> E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E5 ok
  class E2,E3,E4 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                  | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                |
| --- | ----------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                     |
| E2  | `core.forbidden`        | The caller is not an operator.                                             | 403; an anonymous caller is answered 401 by the common steps.                                                                     | none                                                                                                                                                                                                                                                     |
| E3  | `core.not_found`        | No live password credential has the identifier.                            | 404: "No password credential has this identifier."                                                                                | none                                                                                                                                                                                                                                                     |
| E4  | `auth.too_many_records` | The credential has 1000 or more open reset links to retire.                | 409: "This subject has too many sessions or links to change in one step."                                                         | none                                                                                                                                                                                                                                                     |
| E5  | `ok`                    | The link is stored.                                                        | 200 with `token`, shown once, and `expiresAt`.                                                                                    | [reset-job.test.ts](../../test/reset-job.test.ts): "an operator link retires the delivered one before it"; [reset-flow.test.ts](../../test/reset-flow.test.ts): "a newly issued link retires the one before it, and a reset retires any other open link" |

<!-- src: packages/module-auth/src/actions/issue-reset-link.ts:12-28, packages/module-auth/src/policies/issue-reset-link/operator.ts:5-8, packages/module-auth/src/lib/retire-reset-tokens.ts:24-30, packages/module-auth/test/reset-job.test.ts:95, packages/module-auth/test/reset-flow.test.ts:61 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1.
- **S3** The rule `operator` allows an operator inside an entered tenant.
- **S4** The credential is found by its identifier, kind `password` and an empty `revokedAt`.
- **S5** The unused, unexpired links of the credential are read, at most 1000 at a time.
- **S6** The older open links are marked used, then one link is stored that lives 30 minutes. Its token is answered once.

<!-- src: packages/module-auth/src/actions/issue-reset-link.ts:17-28, packages/module-auth/src/lib/retire-reset-tokens.ts:18-34, packages/module-auth/src/lib/reset-token-minutes.ts:2, packages/module-auth/src/lib/reset-token-for.ts:14-31 -->

## Settings and limits

- A reset link lives 30 minutes.
- At most 1000 open reset links per credential are retired in one step.

<!-- src: packages/module-auth/src/lib/reset-token-minutes.ts:2, packages/module-auth/src/lib/retire-reset-tokens.ts:5-30 -->

## Where to go next

- [Reset a password](reset-a-password.md): the holder uses the token.
- [Deliver a password reset](deliver-a-password-reset.md): the delivered way to the same kind of link.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
