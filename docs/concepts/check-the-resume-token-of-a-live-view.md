# Check the resume token of a live view

<!-- page: template=flow-page/1 head=a1eff492 -->

A subscribe that resumes carries an `after` token; the setup refuses a token of the wrong form or another scope before any frame.

<!-- src: packages/core/src/invoker/set-up-subscription.ts:235-241, packages/core/src/invoker/create-live-kernel.ts:282-290, packages/core/src/tokens/decode-state-token.ts:3-24, packages/core/src/tokens/assert-token-scope.ts:6-14 -->

Reached from: [Set up a subscribe](set-up-a-subscribe.md).

## Diagram

```mermaid
flowchart TD
  START(["A plan has an after token or none"])
  S1{"Plan has an after token?"}
  S2{"Token has the state token form?"}
  S3{"Token scope is this scope?"}
  S4["Keep the token for the hub"]
  E1(["E1: ok"])
  E2(["E2: core.malformed_request 400"])
  E3(["E3: core.token_scope_mismatch 422"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E4 ok
  class E2,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The plan has no `after` token. | Nothing is checked; the hub starts from the plan's `from`. | none |
| E2 | `core.malformed_request` | The token does not have the form `v<1 or 2>.<epoch>.<position>.<scope>.<check>`. | 400: "The state token is malformed." with an issue on `state`: "Not a state token." | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "a malformed resume token is core.malformed_request at execute" |
| E3 | `core.token_scope_mismatch` | The scope part of the token is not the scope of the session. | 422: "The token belongs to another scope." | [route-subscribe.test.ts](../../packages/core/src/invoker/route-subscribe.test.ts): "another tenant's token is core.token_scope_mismatch at execute" |
| E4 | `ok` | The token has the form and the scope. | The token goes on to the hub, which judges it against the head. | [create-live-kernel-prepare.test.ts](../../packages/core/src/invoker/create-live-kernel-prepare.test.ts): "prepare checks the token's form and scope" |

<!-- src: packages/core/src/tokens/decode-state-token.ts:3-24, packages/core/src/tokens/assert-token-scope.ts:6-14, packages/core/src/invoker/set-up-subscription.ts:215-240, packages/core/src/invoker/choose-live-plan.ts:21-50, packages/core/src/invoker/route-subscribe.test.ts:145, packages/core/src/invoker/route-subscribe.test.ts:157, packages/core/src/invoker/create-live-kernel-prepare.test.ts:100 -->

## Steps

- **S1** The `after` is the resume token of `invoker.subscribe`, or else the `after` member of a generated watch's input.
- **S2** The token is read in either format. Epoch, position, scope part and check are taken from it.
- **S3** The scope part of a token names its scope. A token made for another tenant is refused.
- **S4** The view's `judge` then answers `resync` for a token of another epoch, of another check, or whose position lies past the head; it throws the two errors above first.

<!-- src: packages/core/src/invoker/choose-live-plan.ts:34-45, packages/core/src/tokens/decode-state-token.ts:12-24, packages/core/src/invoker/create-live-kernel.ts:226-238, packages/core/src/invoker/create-live-kernel.test.ts:99 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/tokens/decode-state-token.ts:4-5 -->

## Where to go next

- [Set up a subscribe](set-up-a-subscribe.md): the setup that runs this check.
- [Build the live view of a plan](build-the-live-view-of-a-plan.md): the view whose `judge` reads the token.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
