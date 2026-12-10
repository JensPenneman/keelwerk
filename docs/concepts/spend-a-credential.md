# Spend a credential

<!-- page: template=flow-page/1 head=a1eff492 -->

A redeemed single-use credential, such as a stream ticket, is marked used in a writing unit, so only one request can use it.

<!-- src: packages/core/src/invoker/edge/spend-credential.ts:8-23 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Resolve the principal of an app call](resolve-the-principal-of-an-app-call.md), [Run the principal resolvers](run-the-principal-resolvers.md).

## Diagram

```mermaid
flowchart TD
  START(["The open has a redemption"])
  S1{"Entity has a usedAt field?"}
  S2{"Entity keeps history in rows?"}
  S3["Read the row in a writing unit"]
  S4{"Row unspent at the redeemed version?"}
  S5["Update usedAt and raise the version"]
  S6{"Unit failed?"}
  S7{"Failure is a conflict?"}
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.ticket_invalid 401"])
  E4(["E4: continues"])
  E5(["E5: core.ticket_invalid 401"])
  E6(["E6: passed through"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 -->|"yes"| E5
  S7 -->|"no"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4,E6 neutral
  class E1,E2,E3,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The entity is not in the app, or has no `usedAt` field. | 500: `"<entity>" cannot hold a single-use credential.` | [spend-credential.test.ts](../../packages/core/src/invoker/edge/spend-credential.test.ts): "an entity of another module, or one without usedAt, is internal" |
| E2 | `core.internal` | The entity keeps its history in the chain. | 500: the message names the entity. Nothing is written. | [spend-credential.test.ts](../../packages/core/src/invoker/edge/spend-credential.test.ts): "an entity that keeps its history in the chain is internal, naming it, and is not written" |
| E3 | `core.ticket_invalid` | The row is missing, already used, or at another version than the redemption names. | 401: "The stream ticket is not valid." | [spend-credential.test.ts](../../packages/core/src/invoker/edge/spend-credential.test.ts): "a second spend is core.ticket_invalid"; [spend-credential.test.ts](../../packages/core/src/invoker/edge/spend-credential.test.ts): "a row at another version, spent or missing is core.ticket_invalid" |
| E4 | `continues` | The update succeeds. | No answer is sent here; the open resolves the principal the redemption stands for. | [spend-credential.test.ts](../../packages/core/src/invoker/edge/spend-credential.test.ts): "spends a ticket once: usedAt and updatedAt are now and the version rises by one" |
| E5 | `core.ticket_invalid` | Another request updated the row between the read and the write. | 401: "The stream ticket is not valid." | [spend-credential.test.ts](../../packages/core/src/invoker/edge/spend-credential.test.ts): "a request that loses the race to the update is core.ticket_invalid" |
| E6 | `passed through` | The unit fails with any error that is not a conflict. | The error, unchanged. | `packages/core/src/invoker/edge/spend-credential.ts:58` |

<!-- src: packages/core/src/invoker/edge/spend-credential.ts:24-27, packages/core/src/invoker/edge/spend-credential.ts:28-33, packages/core/src/invoker/edge/spend-credential.ts:37-46, packages/core/src/errors/core-error-codes.ts:147, packages/core/src/invoker/edge/spend-credential.ts:47-54, packages/core/src/invoker/edge/spend-credential.ts:55-58, packages/core/src/invoker/edge/spend-credential.test.ts:131, packages/core/src/invoker/edge/spend-credential.test.ts:141, packages/core/src/invoker/edge/spend-credential.test.ts:101, packages/core/src/invoker/edge/spend-credential.test.ts:109, packages/core/src/invoker/edge/spend-credential.test.ts:95, packages/core/src/invoker/edge/spend-credential.test.ts:121 -->

## Steps

- **S1** The entity is looked up in the registry of the credential's app. It needs a `usedAt` field.
- **S2** A row-only write would leave the chain without the use, and a rebuild from the chain would make a used credential look unused. So an entity with `history` set to `chain` is refused.
- **S3** The row is read by id in a writing unit of the session's scope.
- **S4** The row must have no `usedAt` and the `version` the redemption names.
- **S5** The row is updated at that version. `usedAt` and `updatedAt` hold the time now and the version rises by one. No change record is written, because the use of a credential is not a fact of the domain.
- **S6** The update is conditional, so of two requests with one credential only one matches.
- **S7** A conflict is answered like any invalid ticket; every other error passes on.

<!-- src: packages/core/src/invoker/edge/spend-credential.ts:24-27, packages/core/src/invoker/edge/spend-credential.ts:9-16, packages/core/src/invoker/edge/spend-credential.ts:29-33, packages/core/src/invoker/edge/spend-credential.ts:36-39, packages/core/src/invoker/edge/spend-credential.ts:40-46, packages/core/src/invoker/edge/spend-credential.ts:47-53, packages/core/src/invoker/edge/spend-credential.ts:55-58 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/edge/spend-credential.ts:18-60 -->

## Where to go next

- [Resolve the principal of an app call](resolve-the-principal-of-an-app-call.md): the steps around a redeemed ticket.
- [Run the principal resolvers](run-the-principal-resolvers.md): where a redemption comes from.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
