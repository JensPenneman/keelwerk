# Check a passkey link

<!-- page: template=flow-page/1 head=a1eff492 -->

The holder of a passkey link learns whose link it is and until when it lives, so an app can show the person.

<!-- src: packages/module-auth/src/actions/check-passkey-link.ts:6-20 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Issue a passkey link](issue-a-passkey-link.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A visitor calls auth.checkPasskeyLink"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Is the token a live passkey link?"}
  S4["Read the subject and the expiry"]
  E1(["E1: shared"])
  E2(["E2: auth.link_invalid 404"])
  E3(["E3: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> E3
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E3 ok
  class E2 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result              | When                                                                                   | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                                             |
| --- | ------------------- | -------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`            | Shared endings of every action call: a common step refuses the call first.             | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                                                                  |
| E2  | `auth.link_invalid` | The token is forged, of another prefix, from another tenant, unknown, used or expired. | 404: "This passkey link is unknown, expired or already used."                                                                     | [passkey-link-refusals.test.ts](../../test/passkey-link-refusals.test.ts): "a forged token, another tenant and a reset token are refused, and the sixth wrong try is rate limited"; [passkey-link-refusals.test.ts](../../test/passkey-link-refusals.test.ts): "a link passes one millisecond before its expiry and is refused at it" |
| E3  | `ok`                | The token names a live link.                                                           | 200 with `subject` and `expiresAt`.                                                                                               | [passkey-link.test.ts](../../test/passkey-link.test.ts): "the operator link registers a first passkey and signs the person in"; [passkey-link.test.ts](../../test/passkey-link.test.ts): "a new link retires the older one"                                                                                                           |

<!-- src: packages/module-auth/src/actions/check-passkey-link.ts:12-19, packages/module-auth/src/lib/open-passkey-link.ts:24-39, packages/module-auth/test/passkey-link-refusals.test.ts:136, packages/module-auth/test/passkey-link-refusals.test.ts:90, packages/module-auth/test/passkey-link.test.ts:24, packages/module-auth/test/passkey-link.test.ts:87 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call. The action is public and a query.
- **S2** The input shape and the admission limits come first. Wrong tokens are charged to the link's bucket; see [Limit attempts](limit-attempts.md). A refusal is the shared ending E1.
- **S3** The token is parsed with the prefix `pkl`, loaded by its public id and verified, then checked for use and expiry. A reset token has another prefix and is refused.
- **S4** The link row names the subject and the expiry. The link is not used up.

<!-- src: packages/module-auth/src/actions/check-passkey-link.ts:16-19, packages/module-auth/src/lib/open-passkey-link.ts:28-39, packages/module-auth/src/contributions/to-core/fills/invocation-middleware.ts:73-82 -->

## Settings and limits

- A passkey link lives 15 minutes.
- `identifierFailedAttempts`: setting, integer from `1`, default `5`; wrong tries per link within `identifierFailureWindowMinutes`.

<!-- src: packages/module-auth/src/lib/passkey-link-minutes.ts:2, packages/module-auth/src/config.ts:28-29 -->

## Where to go next

- [Start a link registration](start-a-link-registration.md): the holder begins the registration.
- [Issue a passkey link](issue-a-passkey-link.md): the operator makes the link.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
