# Run the principal resolvers

<!-- page: template=flow-page/1 head=a1eff492 -->

The open tries the app's principal resolvers in fill order and takes the first that answers with a credential, a redemption or a principal.

<!-- src: packages/core/src/invoker/edge/run-principal-resolvers.ts:81-100 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Resolve the principal of an app call](resolve-the-principal-of-an-app-call.md).

## Diagram

```mermaid
flowchart TD
  START(["The open runs the resolvers"])
  S1{"Fill left to try?"}
  S2{"Fill is a resolver?"}
  S3{"Id is its module's own?"}
  S4{"Resolver threw?"}
  S5{"Request carries a ticket?"}
  S6{"Answered nothing?"}
  S7{"Credential to redeem?"}
  S8{"Redemption allowed?"}
  S9{"Ticket request or anonymous?"}
  S10[["Check the answer of a principal resolver"]]
  S11{"Error kept from a ticket request?"}
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: passed through"])
  E4(["E4: core.internal 500"])
  E5(["E5: continues"])
  E6(["E6: continues"])
  E7(["E7: passed through"])
  E8(["E8: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S11
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S6
  S5 -->|"no"| E3
  S5 -->|"yes"| S1
  S6 -->|"yes"| S1
  S6 -->|"no"| S7
  S7 -->|"yes"| S8
  S7 -->|"no"| S9
  S8 -->|"no"| E4
  S8 -->|"yes"| E5
  S9 -->|"yes"| S1
  S9 -->|"no"| S10
  S10 --> E6
  S11 -->|"yes"| E7
  S11 -->|"no"| E8
  click S10 href "check-the-answer-of-a-principal-resolver.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3,E5,E6,E7,E8 neutral
  class E1,E2,E4 err
  class S10 link
```

Links in the diagram: [Check the answer of a principal resolver](check-the-answer-of-a-principal-resolver.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | A fill of `core.principalResolvers` is not an object with a `resolve` function. | 500: `A fill of core.principalResolvers by "<module>" is not a principal resolver.` | [run-principal-resolvers.ts](../../packages/core/src/invoker/edge/run-principal-resolvers.ts):100-105 |
| E2 | `core.internal` | The resolver's `id` is not an id of the module that filled it. | 500: the message names the module and the id. | [run-principal-resolvers.test.ts](../../packages/core/src/invoker/edge/run-principal-resolvers.test.ts): "a fill answering under an id that is not its module's is internal, whoever's id it copies" |
| E3 | `passed through` | A resolver throws and the request carries no ticket. | The error of the resolver, unchanged; the open fails. | [open-session-redeem-stale-key.test.ts](../../packages/core/src/invoker/open-session-redeem-stale-key.test.ts): "outside a ticket the error still fails the open" |
| E4 | `core.internal` | A redemption names a kernel resolver, the module resolver or an entity of another module. | 500: `... redeemed a credential for a reference or an entity it may not name.` | [open-session-redeem.test.ts](../../packages/core/src/invoker/open-session-redeem.test.ts): "a redemption naming a kernel resolver or an entity of another module is internal" |
| E5 | `continues` | A resolver answers with a redemption the kernel accepts. | No answer is sent here; the placeholder principal and the redemption go on to [Spend a credential](spend-a-credential.md). | [open-session-redeem.test.ts](../../packages/core/src/invoker/open-session-redeem.test.ts): "a redemption opens the session as the principal its reference resolves to" |
| E6 | `continues` | A resolver answers with a principal that is not anonymous, on a request without a ticket. | No answer is sent here; the principal is checked and rebuilt on the linked page. | [run-principal-resolvers.test.ts](../../packages/core/src/invoker/edge/run-principal-resolvers.test.ts): "an honest answer is taken, in the scope of the request" |
| E7 | `passed through` | No resolver answers, and an internal or unavailable error or a non-keelwerk failure was kept from a ticket request. | The kept error, unchanged. | [open-session-redeem-stale-key.test.ts](../../packages/core/src/invoker/open-session-redeem-stale-key.test.ts): "an internal error stays when no resolver redeems, and yields to a redemption" |
| E8 | `continues` | No resolver answers and no error was kept. | No answer is sent here; the open goes on with the anonymous placeholder principal, marked not authenticated. | [run-principal-resolver-ids.test.ts](../../packages/core/src/invoker/edge/run-principal-resolver-ids.test.ts): "what the factory of a resolver is given cannot make the caller an operator when no resolver answers" |

<!-- src: packages/core/src/invoker/edge/run-principal-resolvers.ts:99-106, packages/core/src/invoker/edge/run-principal-resolvers.ts:109-116, packages/core/src/invoker/edge/run-principal-resolvers.ts:128-129, packages/core/src/invoker/edge/run-principal-resolvers.ts:138-160, packages/core/src/invoker/edge/run-principal-resolvers.ts:164-216, packages/core/src/invoker/edge/run-principal-resolvers.ts:218-219, packages/core/src/invoker/open-session-redeem-stale-key.test.ts:100, packages/core/src/invoker/open-session-redeem-stale-key.test.ts:85, packages/core/src/invoker/open-session-redeem.test.ts:13, packages/core/src/invoker/open-session-redeem.test.ts:41, packages/core/src/invoker/edge/run-principal-resolvers.test.ts:25, packages/core/src/invoker/edge/run-principal-resolvers.test.ts:276, packages/core/src/invoker/edge/run-principal-resolver-ids.test.ts:176 -->

## Steps

- **S1** The fills of the core's `core.principalResolvers` point are tried in fill order, each built for the anonymous placeholder principal of the scope.
- **S2** A fill without a `resolve` function is refused.
- **S3** The id is read once. It must be an id of the module that filled the resolver, so a resolver answers under its own module only.
- **S4** The resolver runs in the resolver kit, a read-only unit of the scope. See [Open the resolver kit](open-the-resolver-kit.md).
- **S5** A request with a ticket keeps going after an error of a resolver: the ticket decides alone. A request without a ticket fails with the error.
- **S6** A resolver that answers `null` passes the request to the next fill. The cookie names it asks the host to clear are collected.
- **S7** A resolver may answer with a redemption: a single-use credential that stands for a principal of another resolver.
- **S8** A redemption never names a kernel resolver (`core.system`, `core.runtime`, `core.invoker`, `core.operator`, `core.operatorToken`), the module resolver or an entity outside the answering module.
- **S9** A ticket request takes no principal from a resolver, and an anonymous answer passes to the next fill.
- **S10** Any other answer is checked and rebuilt on the linked page.
- **S11** A ticket error kept in S5 is thrown when no fill answered. The only errors kept are `core.internal`, `core.unavailable` and failures that are not keelwerk errors; other errors are dropped. Without a kept error, the anonymous placeholder is the result.

<!-- src: packages/core/src/invoker/edge/run-principal-resolvers.ts:96-99, packages/core/src/invoker/edge/run-principal-resolvers.ts:100-105, packages/core/src/invoker/edge/run-principal-resolvers.ts:107-116, packages/core/src/invoker/edge/run-principal-resolvers.ts:118-127, packages/core/src/invoker/edge/run-principal-resolvers.ts:128-135, packages/core/src/invoker/edge/keeps-ticket-error.ts:8-9, packages/core/src/invoker/edge/run-principal-resolvers.ts:136-137, packages/core/src/invoker/edge/run-principal-resolvers.ts:21-27, packages/core/src/invoker/edge/run-principal-resolvers.ts:138-152, packages/core/src/invoker/edge/run-principal-resolvers.ts:162-166, packages/core/src/invoker/edge/run-principal-resolvers.ts:218-219 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/edge/run-principal-resolvers.ts:89-220 -->

## Where to go next

- [Check the answer of a principal resolver](check-the-answer-of-a-principal-resolver.md): what the kernel checks in a principal.
- [Spend a credential](spend-a-credential.md): the use of a redeemed ticket.
- [Run the principal enrichers](run-the-principal-enrichers.md): roles and memberships added to the principal.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
