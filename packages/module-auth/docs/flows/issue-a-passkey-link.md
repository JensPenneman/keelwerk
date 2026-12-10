# Issue a passkey link

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator creates a one-time link, valid 15 minutes, by which a person registers a passkey without a session.

<!-- src: packages/module-auth/src/actions/issue-passkey-link.ts:24-56, packages/module-auth/src/lib/retire-passkey-links.ts:17-28 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["An operator calls auth.issuePasskeyLink"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Is the caller an operator?"}
  S4{"Live passkey held without allowExisting?"}
  S5["Retire old links, store the link"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: auth.passkey_exists 409"])
  E4(["E4: auth.too_many_records 409"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 -->|"too many links"| E4
  S5 -->|"stored"| E5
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

| End | Result                  | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                   |
| --- | ----------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                        |
| E2  | `core.forbidden`        | The caller is not an operator.                                             | 403; an anonymous caller is answered 401 by the common steps.                                                                     | [passkey-link-access.test.ts](../../test/passkey-link-access.test.ts): "an issue by a session user, another resolver or nobody is refused and writes no link"                                                               |
| E3  | `auth.passkey_exists`   | The subject holds a live passkey and `allowExisting` is not true.          | 409: "This subject already has a passkey."                                                                                        | [passkey-link.test.ts](../../test/passkey-link.test.ts): "a subject with a passkey needs allowExisting, and the second passkey shares its handle"                                                                           |
| E4  | `auth.too_many_records` | The subject has 1000 or more unused, unexpired links to retire.            | 409: "This subject has too many sessions or links to change in one step."                                                         | `packages/module-auth/src/lib/retire-passkey-links.ts:22-26`                                                                                                                                                                |
| E5  | `ok`                    | The link is stored.                                                        | 200 with `token`, shown once, `expiresAt` and `subject`.                                                                          | [passkey-link.test.ts](../../test/passkey-link.test.ts): "the operator link registers a first passkey and signs the person in"; [passkey-link.test.ts](../../test/passkey-link.test.ts): "a new link retires the older one" |

<!-- src: packages/module-auth/src/actions/issue-passkey-link.ts:24-56, packages/module-auth/src/lib/retire-passkey-links.ts:17-28, packages/module-auth/test/passkey-link-access.test.ts:23, packages/module-auth/test/passkey-link.test.ts:103, packages/module-auth/test/passkey-link.test.ts:24, packages/module-auth/test/passkey-link.test.ts:87 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** The rule `issuePasskeyLink.operator` allows only an operator. The log line names the subject and the expiry, never the token.
- **S4** Without `subject` a new opaque subject is drawn. A subject with a live passkey needs `allowExisting`, so no second way in is handed out by mistake.
- **S5** Unused links of the subject are marked used, so two issues at once leave one live link. The unit is serializable.

<!-- src: packages/module-auth/src/actions/issue-passkey-link.ts:24-56, packages/module-auth/src/lib/retire-passkey-links.ts:17-28 -->

## Settings and limits

- A passkey link lives 15 minutes and is used once.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/actions/issue-passkey-link.ts:24-56, packages/module-auth/src/lib/retire-passkey-links.ts:17-28 -->

## Where to go next

- [Finish a link registration](finish-a-link-registration.md): the person registers with the link.
- [Check a passkey link](check-a-passkey-link.md): the holder asks whose link it is.
- [Start a link registration](start-a-link-registration.md): the holder starts the registration.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
