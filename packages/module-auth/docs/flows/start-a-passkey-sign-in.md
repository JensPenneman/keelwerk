# Start a passkey sign-in

<!-- page: template=flow-page/1 head=a1eff492 -->

A visitor receives a ceremony id and the options their browser needs to offer a passkey, with no account named.

<!-- src: packages/module-auth/src/actions/start-passkey-sign-in.ts:9-65 -->

Reached from: [Auth module flows](README.md), [@keelwerk/module-auth](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Set a relying party](set-a-relying-party.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A visitor calls auth.startPasskeySignIn"])
  S1[["Life of an action call"]]
  S2{"Common steps pass?"}
  S3{"Does the tenant have a relying party?"}
  S4{"Does the party hold a challenge key?"}
  S5["Draw and store a challenge key"]
  S6["Open the challenge key"]
  S7["Sign a challenge for a ceremony"]
  E1(["E1: shared"])
  E2(["E2: auth.passkeys_not_configured 403"])
  E3(["E3: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| S5
  S4 -->|"yes"| S6
  S5 --> S7
  S6 --> S7
  S7 --> E3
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

| End | Result                         | When                                                                       | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                                                                                   |
| --- | ------------------------------ | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`                       | Shared endings of every action call: a common step refuses the call first. | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                                                                                        |
| E2  | `auth.passkeys_not_configured` | The tenant has no relying party.                                           | 403: "Passkeys are not set up for this tenant."                                                                                   | [passkey-sign-in.test.ts](../../test/passkey-sign-in.test.ts): "a start without a relying party is refused"                                                                                                                                                                                                                 |
| E3  | `ok`                           | The tenant has a relying party.                                            | 200 with `ceremonyId` and `options`: `challenge`, `timeout`, `rpId` and `userVerification` set to `required`.                     | [passkey-sign-in.test.ts](../../test/passkey-sign-in.test.ts): "starts with options that name no account, and signs in with Ed25519, P-256 and RSA-2048"; [passkey-sign-in.test.ts](../../test/passkey-sign-in.test.ts): "the start gives the same options to every caller, writes no ceremony, and a replay answers again" |

<!-- src: packages/module-auth/src/actions/start-passkey-sign-in.ts:34-64, packages/module-auth/src/errors/passkeys-not-configured.ts:3-5, packages/module-auth/test/passkey-sign-in.test.ts:143, packages/module-auth/test/passkey-sign-in.test.ts:39, packages/module-auth/test/passkey-sign-in.test.ts:117 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call. The action is public.
- **S2** The input shape and the admission limits come first. The start pays the address bucket only; see [Limit attempts](limit-attempts.md). A refusal is the shared ending E1.
- **S3** The relying party of the tenant is read from the slot `tenant`.
- **S4** A party made before challenge keys existed has none.
- **S5** A key is drawn and stored on the party. Every `setRelyingParty` draws a new key.
- **S6** The stored key is opened for this call.
- **S7** The challenge carries its own expiry, 5 minutes ahead, and a MAC under the tenant's key. No ceremony row is written, and the answer is the same for every caller.

<!-- src: packages/module-auth/src/actions/start-passkey-sign-in.ts:35-63, packages/module-auth/src/lib/ceremony-minutes.ts:2 -->

## Settings and limits

- A sign-in challenge lives 5 minutes.
- `addressAttemptsPerMinute`: setting, integer from `1`, default `10`; starts per minute per remote address.

<!-- src: packages/module-auth/src/lib/ceremony-minutes.ts:2, packages/module-auth/src/config.ts:24, packages/module-auth/src/contributions/to-core/fills/invocation-middleware.ts:139-145 -->

## Where to go next

- [Sign in with a passkey](sign-in-with-a-passkey.md): the browser answers the challenge.
- [Set a relying party](set-a-relying-party.md): the operator sets the party this page reads.
- [Auth module flows](README.md): every flow of this package.
- [@keelwerk/module-auth](../../README.md): what the package adds and how to use it.
