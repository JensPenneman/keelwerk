# Set a relying party

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator sets the host name and the origins that the passkeys of a tenant belong to.

<!-- src: packages/module-auth/src/actions/set-relying-party.ts:8-62 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Start a passkey registration](start-a-passkey-registration.md), [Start a passkey sign-in](start-a-passkey-sign-in.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["An operator calls auth.setRelyingParty"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Is the caller an operator?"}
  S4{"Do the id and origins pass?"}
  S5{"Does a passkey use the old id?"}
  S6{"Is abandonPasskeys true?"}
  S7["Store the party and a key"]
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: core.validation 422"])
  E4(["E4: auth.relying_party_in_use 409"])
  E5(["E5: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| S7
  S5 -->|"yes"| S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 --> E5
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

| End | Result                      | When                                                                                            | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                                               |
| --- | --------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                    | Shared endings of every action call: a common step refuses the call first.                      | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                                                                    |
| E2  | `core.forbidden`            | The caller is not an operator.                                                                  | 403; an anonymous caller is answered 401 by the common steps.                                                                     | [relying-party-guard.test.ts](../../test/relying-party-guard.test.ts): "a session user, an anonymous caller and another resolver are refused, with or without the flag"; [passkey-access.test.ts](../../test/passkey-access.test.ts): "setRelyingParty refuses a non-operator and each bad input, and a second call replaces the first" |
| E3  | `core.validation`           | The id is not a lower-case host name, or there are not 1 to 8 acceptable origins.               | 422 with a message that names the first failed check, for example "There must be between 1 and 8 origins."                        | [passkey-access.test.ts](../../test/passkey-access.test.ts): "setRelyingParty refuses a non-operator and each bad input, and a second call replaces the first"                                                                                                                                                                          |
| E4  | `auth.relying_party_in_use` | The id changes while a live passkey is bound to the old one, and `abandonPasskeys` is not true. | 409: "Passkeys are bound to the current relying party id."; nothing is written.                                                   | [relying-party-guard.test.ts](../../test/relying-party-guard.test.ts): "a new rpId under a live passkey is auth.relying_party_in_use, writes nothing, and the passkey still signs in"                                                                                                                                                   |
| E5  | `ok`                        | The party is created or replaced.                                                               | 200 with `rpId`.                                                                                                                  | [relying-party-guard.test.ts](../../test/relying-party-guard.test.ts): "the same rpId with a new name and origins needs no flag"; [relying-party-guard.test.ts](../../test/relying-party-guard.test.ts): "abandonPasskeys moves it with one warn line, and the passkey next sign-in is refused"                                         |

<!-- src: packages/module-auth/src/actions/set-relying-party.ts:29-61, packages/module-auth/src/lib/relying-party-problem.ts:27-39, packages/module-auth/src/policies/set-relying-party/operator.ts:5-8, packages/module-auth/src/errors/relying-party-in-use.ts:3-5, packages/module-auth/test/relying-party-guard.test.ts:134, packages/module-auth/test/passkey-access.test.ts:119, packages/module-auth/test/relying-party-guard.test.ts:87, packages/module-auth/test/relying-party-guard.test.ts:37, packages/module-auth/test/relying-party-guard.test.ts:106 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call.
- **S2** The input shape comes first: `rpId` 1 to 253 characters, `name` 1 to 64, each origin at most 300. A refusal is the shared ending E1.
- **S3** The rule `operator` allows an operator, once per tenant at set-up; a second call replaces the first.
- **S4** The id is a lower-case host name, no IP address. One to eight origins, spelled as `new URL` spells them, are https on the id or under it; `localhost` may use http.
- **S5** Only a changed id is judged. The unit is serializable, so a registration finishing beside the move cannot leave a passkey under the old id.
- **S6** With `abandonPasskeys` true the passkeys stop working and one warning line says so.
- **S7** Every call draws a new challenge key, so the sign-ins that were open end.

<!-- src: packages/module-auth/src/actions/set-relying-party.ts:19-23, packages/module-auth/src/actions/set-relying-party.ts:29-61, packages/module-auth/src/lib/relying-party-problem.ts:1-39 -->

## Settings and limits

- At most 8 origins; each at most 300 characters.
- `rpId` 1 to 253 characters; `name` 1 to 64 characters.

<!-- src: packages/module-auth/src/actions/set-relying-party.ts:19-23, packages/module-auth/src/lib/relying-party-problem.ts:4 -->

## Where to go next

- [Start a passkey registration](start-a-passkey-registration.md): the person registers under the party.
- [Start a passkey sign-in](start-a-passkey-sign-in.md): a visitor signs in under the party.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
