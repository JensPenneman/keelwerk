# Start a link registration

<!-- page: template=flow-page/1 head=a1eff492 -->

A visitor with an operator's passkey link receives the creation options for a first passkey of the link's subject.

<!-- src: packages/module-auth/src/actions/start-link-registration.ts:11-30, packages/module-auth/src/lib/start-registration-ceremony.ts:53-124 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Issue a passkey link](issue-a-passkey-link.md), [Check a passkey link](check-a-passkey-link.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A visitor calls auth.startLinkRegistration"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Is the token a live passkey link?"}
  S4{"Does the tenant have a relying party?"}
  S5{"Does the subject hold under 25 passkeys?"}
  S6["Store a ceremony for the link"]
  E1(["E1: shared"])
  E2(["E2: auth.link_invalid 404"])
  E3(["E3: auth.passkeys_not_configured 403"])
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

| End | Result                         | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                                              |
| --- | ------------------------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                       | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                                                                   |
| E2  | `auth.link_invalid`            | The token is forged, of another prefix, unknown, used or expired.          | 404: "This passkey link is unknown, expired or already used."                                                                     | [passkey-link-refusals.test.ts](../../test/passkey-link-refusals.test.ts): "a used link is refused on a start and on a finish of another ceremony"; [passkey-link-refusals.test.ts](../../test/passkey-link-refusals.test.ts): "a forged token, another tenant and a reset token are refused, and the sixth wrong try is rate limited" |
| E3  | `auth.passkeys_not_configured` | The tenant has no relying party.                                           | 403: "Passkeys are not set up for this tenant."                                                                                   | none                                                                                                                                                                                                                                                                                                                                   |
| E4  | `auth.too_many_records`        | The link's subject already holds 25 live passkeys.                         | 409: "This subject has too many sessions or links to change in one step."                                                         | none                                                                                                                                                                                                                                                                                                                                   |
| E5  | `ok`                           | Every check passes.                                                        | 200 with `ceremonyId` and `options`, the creation options for the browser, shown once.                                            | [passkey-link.test.ts](../../test/passkey-link.test.ts): "the operator link registers a first passkey and signs the person in"; [passkey-link-ceremony.test.ts](../../test/passkey-link-ceremony.test.ts): "a live passkey or an open session ceremony gives its handle again and draws nothing"                                       |

<!-- src: packages/module-auth/src/actions/start-link-registration.ts:26-29, packages/module-auth/src/lib/open-passkey-link.ts:24-39, packages/module-auth/src/lib/start-registration-ceremony.ts:55-58, packages/module-auth/src/lib/start-registration-ceremony.ts:80-123, packages/module-auth/src/lib/max-passkeys.ts:2, packages/module-auth/test/passkey-link-refusals.test.ts:36, packages/module-auth/test/passkey-link-refusals.test.ts:136, packages/module-auth/test/passkey-link.test.ts:24, packages/module-auth/test/passkey-link-ceremony.test.ts:151 -->

## Steps

- **S1** The call is admitted as for every action call. The action is public: the link is the authority, so no session and no recent sign-in is asked for.
- **S2** The input shape and the admission limits come first. A wrong token is charged to the link's bucket; see [Limit attempts](limit-attempts.md). A refusal is the shared ending E1.
- **S3** The token has the prefix `pkl`, is loaded by public id and verified; an unknown id costs the same. Every cause answers alike and is logged by check name only.
- **S4** The relying party of the tenant is read from the slot `tenant`.
- **S5** At most 25 live passkeys per subject.
- **S6** The ceremony of kind `register` carries the link and never outlives it. The link is not used up: each start within its 15 minutes writes one ceremony.

<!-- src: packages/module-auth/src/actions/start-link-registration.ts:11-30, packages/module-auth/src/lib/open-passkey-link.ts:28-39, packages/module-auth/src/lib/start-registration-ceremony.ts:55-83 -->

## Settings and limits

- A passkey link lives 15 minutes; a ceremony lives 5 minutes, capped by the link.
- At most 25 live passkeys per subject.

<!-- src: packages/module-auth/src/lib/passkey-link-minutes.ts:2, packages/module-auth/src/lib/ceremony-minutes.ts:2, packages/module-auth/src/lib/max-passkeys.ts:2, packages/module-auth/src/lib/start-registration-ceremony.ts:81-83 -->

## Where to go next

- [Finish a link registration](finish-a-link-registration.md): the browser returns the new passkey.
- [Check a passkey link](check-a-passkey-link.md): the holder first asks whose link it is.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
