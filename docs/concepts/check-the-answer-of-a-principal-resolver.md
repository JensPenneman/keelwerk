# Check the answer of a principal resolver

<!-- page: template=flow-page/1 head=a1eff492 -->

The kernel refuses a principal a resolver may not answer and rebuilds an honest one with the resolver's id and the request's scope.

<!-- src: packages/core/src/invoker/edge/run-principal-resolvers.ts:165-216 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Run the principal resolvers](run-the-principal-resolvers.md).

## Diagram

```mermaid
flowchart TD
  START(["A resolver answers with a principal"])
  S1{"Principal only the kernel mints?"}
  S2{"Operator from a module?"}
  S3{"Reference names another resolver?"}
  S4{"User subject not in lower case?"}
  S5[["Keep the memberships of a fill"]]
  S6["Rebuild the principal"]
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.internal 500"])
  E4(["E4: core.internal 500"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| S5
  S5 --> S6
  S6 --> E5
  click S5 href "keep-the-memberships-of-a-fill.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
  class S5 link
```

Links in the diagram: [Keep the memberships of a fill](keep-the-memberships-of-a-fill.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The principal is a system principal, or its `via` or reference names the module resolver or a kernel resolver. | 500: `A fill of core.principalResolvers by "<module>" answered <what>.` | [run-principal-resolvers.test.ts](../../packages/core/src/invoker/edge/run-principal-resolvers.test.ts): "not even the object the kernel minted gets through a resolver's hands" |
| E2 | `core.internal` | The principal is an operator and the answering module is not `core`. | 500: `A fill of core.principalResolvers by "<module>" answered an operator.` | [run-principal-resolvers.test.ts](../../packages/core/src/invoker/edge/run-principal-resolvers.test.ts): "an operator answered by a module's resolver is internal" |
| E3 | `core.internal` | The principal's reference names a resolver other than the one that answered. | 500: the message names both resolver ids. | [run-principal-resolvers.test.ts](../../packages/core/src/invoker/edge/run-principal-resolvers.test.ts): "a principal whose reference names another resolver is internal" |
| E4 | `core.internal` | The principal is a person whose subject id is not in lower case. | 500: `... answered a user whose subject id is not in lower case.` | [run-principal-resolvers.test.ts](../../packages/core/src/invoker/edge/run-principal-resolvers.test.ts): "a user whose subject id is in upper case is an internal error, a lower-case one is taken" |
| E5 | `continues` | Every check passes and the memberships are kept. | No answer is sent here; the open goes on with the rebuilt principal, its effects and its cookie names. | [run-principal-resolvers.test.ts](../../packages/core/src/invoker/edge/run-principal-resolvers.test.ts): "the principal says through the resolver that answered, whatever the answer says" |

<!-- src: packages/core/src/invoker/edge/run-principal-resolvers.ts:44-53, packages/core/src/invoker/edge/run-principal-resolvers.ts:167-174, packages/core/src/invoker/edge/run-principal-resolvers.ts:177-183, packages/core/src/invoker/edge/run-principal-resolvers.ts:187-194, packages/core/src/invoker/edge/run-principal-resolvers.ts:195-201, packages/core/src/invoker/edge/run-principal-resolvers.ts:202-216, packages/core/src/invoker/edge/run-principal-resolvers.test.ts:60, packages/core/src/invoker/edge/run-principal-resolvers.test.ts:135, packages/core/src/invoker/edge/run-principal-resolvers.test.ts:110, packages/core/src/invoker/edge/run-principal-resolvers.test.ts:70, packages/core/src/invoker/edge/run-principal-resolvers.test.ts:288 -->

## Steps

- **S1** The kernel alone mints a system principal and the principals of its own resolvers. The kernel resolvers are `core.system`, `core.runtime`, `core.invoker`, `core.operator`, `core.operatorToken` and the module resolver.
- **S2** An operator skips the backend and tenant checks of the gate, so only the core's own resolver answers one.
- **S3** The reference of a principal names the resolver that answered. A job finds the resolver again by that name.
- **S4** A person's subject id is stored in lower case.
- **S5** The principal's memberships are kept or refused on the linked page.
- **S6** The principal is built anew. Its `via` is the resolver's id, whatever the answer says, and its scope is the request's backend and tenant. The resolution's effects, cookie names, cache rows and renewal cookie go on with it.

<!-- src: packages/core/src/invoker/edge/run-principal-resolvers.ts:21-27, packages/core/src/invoker/edge/run-principal-resolvers.ts:44-53, packages/core/src/invoker/edge/run-principal-resolvers.ts:175-183, packages/core/src/invoker/edge/run-principal-resolvers.ts:184-194, packages/core/src/invoker/edge/run-principal-resolvers.ts:195-201, packages/core/src/invoker/edge/run-principal-resolvers.ts:202-206, packages/core/src/invoker/edge/run-principal-resolvers.ts:207-216 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/edge/run-principal-resolvers.ts:165-216 -->

## Where to go next

- [Keep the memberships of a fill](keep-the-memberships-of-a-fill.md): the check of the memberships.
- [Run the principal resolvers](run-the-principal-resolvers.md): the loop that calls this check.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
