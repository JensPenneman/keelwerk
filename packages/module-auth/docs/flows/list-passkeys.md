# List passkeys

<!-- page: template=flow-page/1 head=a1eff492 -->

A signed-in person reads their own live passkeys, oldest first, without any secret.

<!-- src: packages/module-auth/src/actions/list-passkeys.ts:5-54 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Finish a passkey registration](finish-a-passkey-registration.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A person calls auth.listPasskeys"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Signed in with a session?"}
  S4["Read live passkeys of the person"]
  S5["Sort oldest first and map members"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> S5
  S5 --> E3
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

| End | Result           | When                                                                       | The caller receives                                                                                                                                                          | Proved by                                                                                                                                                                                                                                                                                                |
| --- | ---------------- | -------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`         | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them.                                            | none                                                                                                                                                                                                                                                                                                     |
| E2  | `core.forbidden` | The caller is not a person signed in with a session.                       | 403, with the session-only reason for a person of another resolver; an anonymous caller is answered 401 by the common steps.                                                 | [passkey-list.test.ts](../../test/passkey-list.test.ts): "refuses an anonymous caller, another resolver and an operator, and writes nothing"                                                                                                                                                             |
| E3  | `ok`             | The caller is a person signed in with a session.                           | 200 with `passkeys`, each with `credentialId`, `deviceType`, `createdAt` and the members the row holds; never the key, the authenticator id, the user handle or the counter. | [passkey-list.test.ts](../../test/passkey-list.test.ts): "lists the live passkeys of the caller, oldest first, with exactly the members of the list"; [passkey-list.test.ts](../../test/passkey-list.test.ts): "never lists a password credential, another subject, another tenant or a revoked passkey" |

<!-- src: packages/module-auth/src/actions/list-passkeys.ts:10-54, packages/module-auth/src/policies/list-passkeys/session-only.ts:7-12, packages/module-auth/src/policies/list-passkeys/signed-in.ts:5, packages/module-auth/test/passkey-list.test.ts:110, packages/module-auth/test/passkey-list.test.ts:21, packages/module-auth/test/passkey-list.test.ts:81 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1.
- **S3** The rule `sessionOnly` denies a person whose principal reference does not name this module's session resolver.
- **S4** Credentials of kind `passkey` with an empty `revokedAt`, and with both the authenticator id and the key present. A subject erased from the store reads as none.
- **S5** Rows are ordered by `createdAt`, then by id. `label` is the name a rename set and is absent until one did. `deviceType` is `multiDevice` when the passkey is backup eligible.

<!-- src: packages/module-auth/src/actions/list-passkeys.ts:31-53, packages/module-auth/src/lib/live-passkeys.ts:14-23, packages/module-auth/src/policies/list-passkeys/session-only.ts:7-12 -->

## Settings and limits

- At most 25 live passkeys per person; the read takes at most 26 rows.

<!-- src: packages/module-auth/src/lib/max-passkeys.ts:2, packages/module-auth/src/lib/live-passkeys.ts:18-21 -->

## Where to go next

- [Rename a passkey](rename-a-passkey.md): the person names a passkey in the list.
- [Remove a passkey](remove-a-passkey.md): the person removes one.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
