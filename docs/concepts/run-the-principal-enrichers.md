# Run the principal enrichers

<!-- page: template=flow-page/1 head=a1eff492 -->

After a person or service is resolved, the app's principal enrichers add roles and memberships once for the session.

<!-- src: packages/core/src/invoker/edge/run-principal-enrichers.ts:19-31 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Resolve the principal of an app call](resolve-the-principal-of-an-app-call.md).

## Diagram

```mermaid
flowchart TD
  START(["The open has a resolved principal"])
  S1{"Person or service?"}
  S2{"Enricher fill left?"}
  S3{"Fill is an enricher?"}
  S4{"Enricher threw?"}
  S5[["Keep the memberships of a fill"]]
  S6["Rebuild the principal"]
  E1(["E1: continues"])
  E2(["E2: core.internal 500"])
  E3(["E3: passed through"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S6
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| E3
  S4 -->|"no"| S5
  S5 --> S2
  S6 --> E4
  click S5 href "keep-the-memberships-of-a-fill.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3,E4 neutral
  class E2 err
  class S5 link
```

Links in the diagram: [Keep the memberships of a fill](keep-the-memberships-of-a-fill.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | The principal is anonymous, an operator or the system. | No answer is sent here; the principal goes on unchanged. | `packages/core/src/invoker/edge/run-principal-enrichers.ts:31` |
| E2 | `core.internal` | A fill of `core.principalEnrichers` has no `enrich` function. | 500: `A fill of core.principalEnrichers by "<module>" is not a principal enricher.` | [run-principal-enrichers.ts](../../packages/core/src/invoker/edge/run-principal-enrichers.ts):35-41 |
| E3 | `passed through` | An enricher fails while it runs, or a membership it returns is refused by [Keep the memberships of a fill](keep-the-memberships-of-a-fill.md). | The error, unchanged; the open fails. | [run-principal-enrichers.test.ts](../../packages/core/src/invoker/edge/run-principal-enrichers.test.ts): "a kind that only starts like the module id is refused too" |
| E4 | `continues` | Every fill has run. | No answer is sent here; the open goes on with a rebuilt frozen principal that holds the added roles and memberships. | [run-principal-enrichers.test.ts](../../packages/core/src/invoker/edge/run-principal-enrichers.test.ts): "a fill of members adds a membership of its own kind"; [run-principal-enrichers.test.ts](../../packages/core/src/invoker/edge/run-principal-enrichers.test.ts): "the enriched principal is a new one and is frozen" |

<!-- src: packages/core/src/invoker/edge/run-principal-enrichers.ts:31, packages/core/src/invoker/edge/run-principal-enrichers.ts:35-41, packages/core/src/invoker/edge/run-principal-enrichers.ts:42-49, packages/core/src/invoker/edge/run-principal-enrichers.test.ts:54, packages/core/src/invoker/edge/run-principal-enrichers.ts:51, packages/core/src/invoker/edge/run-principal-enrichers.test.ts:26, packages/core/src/invoker/edge/run-principal-enrichers.test.ts:32 -->

## Steps

- **S1** Only a person or a service is enriched. Every other principal is returned as it is.
- **S2** The fills of `core.principalEnrichers` run in fill order, each built for the principal.
- **S3** A fill must be an object with an `enrich` function.
- **S4** The enricher runs in the resolver kit, a read-only unit of the scope, and answers `roles` and `memberships`, each optional. See [Open the resolver kit](open-the-resolver-kit.md).
- **S5** The roles join the principal's role set; roles are not checked. The memberships are kept as the linked page describes.
- **S6** The principal is built anew with the collected roles and memberships.

<!-- src: packages/core/src/invoker/edge/run-principal-enrichers.ts:31, packages/core/src/invoker/edge/run-principal-enrichers.ts:34, packages/core/src/invoker/edge/run-principal-enrichers.ts:35-41, packages/core/src/invoker/edge/run-principal-enrichers.ts:42-45, packages/core/src/invoker/edge/run-principal-enrichers.ts:46-49, packages/core/src/invoker/edge/run-principal-enrichers.test.ts:127, packages/core/src/invoker/edge/run-principal-enrichers.ts:51 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/edge/run-principal-enrichers.ts:27-52 -->

## Where to go next

- [Keep the memberships of a fill](keep-the-memberships-of-a-fill.md): the check of the memberships.
- [Run the principal resolvers](run-the-principal-resolvers.md): the step before this one.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
