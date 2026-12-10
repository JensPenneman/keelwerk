# Finish a link registration

<!-- page: template=flow-page/1 head=a1eff492 -->

A person with an operator's link returns the browser's answer, registers a passkey and receives a session token, shown once.

<!-- src: packages/module-auth/src/actions/finish-link-registration.ts:24-92, packages/module-auth/src/actions/start-link-registration.ts:19-30 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Issue a passkey link](issue-a-passkey-link.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A visitor calls auth.finishLinkRegistration"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Is it an open link ceremony?"}
  S4{"Is the link unused and unexpired?"}
  S5{"What do the answer checks give?"}
  S6["Register passkey, open session"]
  E1(["E1: shared"])
  E2(["E2: auth.ceremony_invalid 422"])
  E3(["E3: auth.link_invalid 404"])
  E4(["E4: auth.passkey_refused 422"])
  E5(["E5: auth.too_many_records 409"])
  E6(["E6: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"ceremony mismatch"| E2
  S5 -->|"refused"| E4
  S5 -->|"cap reached"| E5
  S5 -->|"accepted"| S6
  S6 --> E6
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E6 ok
  class E2,E3,E4,E5 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result                  | When                                                                                          | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                                                     |
| --- | ----------------------- | --------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                | Shared endings of every action call: a common step refuses the call first.                    | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                                                                          |
| E2  | `auth.ceremony_invalid` | The ceremony is missing, used, expired or not made from a link.                               | 422: "This passkey ceremony is unknown, expired or already used."                                                                 | [passkey-link-ceremony.test.ts](../../test/passkey-link-ceremony.test.ts): "a link finish whose handle no live passkey carries is refused as an invalid ceremony"; [passkey-link-refusals.test.ts](../../test/passkey-link-refusals.test.ts): "a session ceremony on the link finish, and a link ceremony on the session finish, are refused" |
| E3  | `auth.link_invalid`     | The link of the ceremony is missing, used or expired.                                         | 404: "This passkey link is unknown, expired or already used."                                                                     | [passkey-link-refusals.test.ts](../../test/passkey-link-refusals.test.ts): "a used link is refused on a start and on a finish of another ceremony"                                                                                                                                                                                            |
| E4  | `auth.passkey_refused`  | An answer check fails: origin, challenge, flags, key, attestation or an id registered before. | 422: "The passkey could not be verified."; the link stays unused.                                                                 | [passkey-link-ceremony.test.ts](../../test/passkey-link-ceremony.test.ts): "a wrong origin, a replayed challenge and a tampered signature leave the link unused"                                                                                                                                                                              |
| E5  | `auth.too_many_records` | The subject already holds 25 live passkeys.                                                   | 409: "This subject has too many sessions or links to change in one step."                                                         | `packages/module-auth/src/lib/finish-registration.ts:60-66`; `packages/module-auth/src/lib/verify-registration.ts:139`                                                                                                                                                                                                                        |
| E6  | `ok`                    | Every check passes.                                                                           | 200 with `sessionToken`, `sessionId`, `expiresAt`, `subject`, `credentialId`; over HTTP the token travels in the session cookie.  | [passkey-link.test.ts](../../test/passkey-link.test.ts): "the operator link registers a first passkey and signs the person in"; [passkey-link-refusals.test.ts](../../test/passkey-link-refusals.test.ts): "two finishes sent together on one link give one passkey and one session"                                                          |

<!-- src: packages/module-auth/src/actions/finish-link-registration.ts:24-92, packages/module-auth/src/actions/start-link-registration.ts:19-30, packages/module-auth/test/passkey-link-ceremony.test.ts:179, packages/module-auth/test/passkey-link-refusals.test.ts:176, packages/module-auth/test/passkey-link-refusals.test.ts:36, packages/module-auth/test/passkey-link-ceremony.test.ts:61, packages/module-auth/test/passkey-link.test.ts:24, packages/module-auth/test/passkey-link-refusals.test.ts:64 -->

## Steps

- **S1** The session opens, the credentials are read and the call is admitted, as for every action call.
- **S2** The input shape, the caller's rights and the admission limits come first. A refusal is the shared ending E1, listed on [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).
- **S3** The ceremony comes from `auth.startLinkRegistration`, which needs the link and no session. A ceremony never outlives its link, so a finish at the link's expiry is answered here.
- **S4** The link row is read again; a refusal is logged with the check name `link`, never the token.
- **S5** The same checks as a registration with a session. A refusal burns the ceremony in the common steps.
- **S6** The credential is stored with `addedBy` set to `link`, the ceremony and the link are marked used and a session opens, in one serializable unit.

<!-- src: packages/module-auth/src/actions/finish-link-registration.ts:24-92, packages/module-auth/src/actions/start-link-registration.ts:19-30 -->

## Settings and limits

- A passkey link lives 15 minutes and is used once; at most 25 live passkeys per person.

<!-- src: packages/module-auth/src/config.ts:9-30, packages/module-auth/src/actions/finish-link-registration.ts:24-92, packages/module-auth/src/actions/start-link-registration.ts:19-30 -->

## Where to go next

- [Resolve a session](resolve-a-session.md): the session token on each request.
- [Link a passkey profile](link-a-passkey-profile.md): the passkey takes the profile id.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
