# Judge a pokes token

<!-- page: template=flow-page/1 head=a1eff492 -->

A pokes subscription that resumes with a token is judged against the view: the stream continues from the token's position or resets to resync.

<!-- src: packages/core/src/invoker/create-live-pokes-view.ts:110-116, packages/core/src/live/live-pokes-view.ts:27-28 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Build the pokes view of a session](build-the-pokes-view-of-a-session.md).

## Diagram

```mermaid
flowchart TD
  START(["A resume token meets a pokes view"])
  S1{"Token well formed?"}
  S2{"Token of this scope?"}
  S3{"Epoch is the current one?"}
  S4{"Sealed check holds?"}
  S5{"Position beyond the head?"}
  E1(["E1: core.malformed_request 400"])
  E2(["E2: core.token_scope_mismatch 422"])
  E3(["E3: reset"])
  E4(["E4: reset"])
  E5(["E5: reset"])
  E6(["E6: done"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"yes"| E5
  S5 -->|"no"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E4,E5,E6 neutral
  class E1,E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.malformed_request` | The token does not have the form of a state token. | 400: "The state token is malformed." with an issue on `state`. At set-up the subscribe is refused with it. | [pokes.test.ts](../../packages/live/test/pokes/pokes.test.ts): "a token of another scope is refused and a malformed one is a validation error" |
| E2 | `core.token_scope_mismatch` | The token belongs to another scope. | 422: "The token belongs to another scope." At set-up the subscribe is refused with it. | [pokes.test.ts](../../packages/live/test/pokes/pokes.test.ts): "a token of another scope is refused and a malformed one is a validation error" |
| E3 | `reset` | The token's epoch is not the scope's current epoch. | The stream ends with a reset frame, reason `resync`. | `packages/core/src/invoker/create-live-pokes-view.ts:113` |
| E4 | `reset` | The sealed check of the token does not hold, or the token has the first format. | The stream ends with a reset frame, reason `resync`. | [pokes.test.ts](../../packages/live/test/pokes/pokes.test.ts): "a token of a reader with another plan ends the stream at the join with reset resync" |
| E5 | `reset` | The token's position is beyond the head. | The stream ends with a reset frame, reason `resync`. | `packages/core/src/invoker/create-live-pokes-view.ts:115` |
| E6 | `done` | The token passes every check. | No HTTP answer. The view returns the token's position, and the stream goes on from it. | `packages/core/src/invoker/create-live-pokes-view.ts:115` |

<!-- src: packages/core/src/tokens/decode-state-token.ts:7-17, packages/core/src/tokens/assert-token-scope.ts:6-14, packages/core/src/invoker/create-live-pokes-view.ts:113, packages/core/src/invoker/create-live-pokes-view.ts:114, packages/core/src/invoker/create-live-pokes-view.ts:115, packages/core/src/tokens/token-check-holds.ts:5-10, packages/live/src/pokes/create-pokes-source.ts:168-175, packages/live/test/pokes/pokes.test.ts:146-165, packages/live/test/pokes/pokes.test.ts:167-182 -->

## Steps

- **S1** The token is read as a state token of either format. The set-up of the subscribe reads it first, so a malformed token refuses the subscribe.
- **S2** The scope part of the token must equal the view's scope. The set-up checks it as well.
- **S3** The epoch must be the one the scope has at the time of the judgement; the view reads it again for each judgement when the invoker has an epoch function.
- **S4** The token carries a check sealed with the scope's key. It must equal the check of the view, which depends on the view's entities and the API version. A token of the first format never holds.
- **S5** A token ahead of the head of the log cannot be followed. The hub's pokes source calls this judgement when the reader joins. When it answers a position behind the head and the view has entities, one poke naming all of them is sent first.

<!-- src: packages/core/src/invoker/set-up-subscription.ts:234-238, packages/core/src/tokens/decode-state-token.ts:7-26, packages/core/src/invoker/create-live-pokes-view.ts:111-112, packages/core/src/invoker/create-live-pokes-view.ts:113, packages/core/src/invoker/create-live-pokes-view.ts:114, packages/core/src/tokens/token-check-holds.ts:5-10, packages/core/src/invoker/create-live-pokes-view.ts:115, packages/live/src/pokes/create-pokes-source.ts:168-181 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/create-live-pokes-view.ts:110-116 -->

## Where to go next

- [Build the pokes view of a session](build-the-pokes-view-of-a-session.md): the view that judges the token.
- [Check the resume token of a live view](check-the-resume-token-of-a-live-view.md): the same check for an entity subscription.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
