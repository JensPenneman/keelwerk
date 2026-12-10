# Keep the memberships of a fill

<!-- page: template=flow-page/1 head=a1eff492 -->

A principal resolver or enricher may return memberships only of its own module's kinds; the kernel copies and checks them.

<!-- src: packages/core/src/invoker/edge/keep-own-memberships.ts:5-16 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Check the answer of a principal resolver](check-the-answer-of-a-principal-resolver.md), [Run the principal enrichers](run-the-principal-enrichers.md).

## Diagram

```mermaid
flowchart TD
  START(["A fill returns memberships"])
  S1["Copy the list"]
  S2{"Every member field is text?"}
  S3{"Every kind is the module's own?"}
  E1(["E1: core.internal 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | A membership has a `kind`, `id` or `role` that is not text. | 500: `A fill of <point> by "<module>" returned memberships[<index>] with a member that is not text.` | [keep-own-memberships.ts](../../packages/core/src/invoker/edge/keep-own-memberships.ts):21-28 |
| E2 | `core.internal` | A membership's kind does not start with the module id and a dot. | 500: the message names the kind and the module, never the id or the role. | [run-principal-enrichers.test.ts](../../packages/core/src/invoker/edge/run-principal-enrichers.test.ts): "a fill of another module that returns the kind of members is internal and names no member value"; [run-principal-resolvers.test.ts](../../packages/core/src/invoker/edge/run-principal-resolvers.test.ts): "a kind that only starts like the module id is refused too" |
| E3 | `continues` | Every membership passes. | No answer is sent here; the copy that was checked is the one kept. | [run-principal-resolvers.test.ts](../../packages/core/src/invoker/edge/run-principal-resolvers.test.ts): "a resolver's own kind is taken"; [run-principal-copy.test.ts](../../packages/core/src/invoker/edge/run-principal-copy.test.ts): "the memberships an enricher returns are checked as they are kept" |

<!-- src: packages/core/src/invoker/edge/keep-own-memberships.ts:21-28, packages/core/src/invoker/edge/keep-own-memberships.ts:29-34, packages/core/src/invoker/edge/keep-own-memberships.ts:36, packages/core/src/invoker/edge/run-principal-enrichers.test.ts:41, packages/core/src/invoker/edge/run-principal-resolvers.test.ts:213, packages/core/src/invoker/edge/run-principal-resolvers.test.ts:264, packages/core/src/invoker/edge/run-principal-copy.test.ts:70 -->

## Steps

- **S1** The list is read once, by length and index, and each entry is reduced to `kind`, `id` and `role`. A value that reads differently the second time cannot land a kind that was not checked.
- **S2** Each of the three members must be text.
- **S3** A module's authorization helpers trust the kinds of their own module, so a kind must start with `<module>.`. The same rule holds for a resolver and for an enricher.

<!-- src: packages/core/src/invoker/edge/keep-own-memberships.ts:5-11, packages/core/src/invoker/edge/keep-own-memberships.ts:17-20, packages/core/src/invoker/edge/keep-own-memberships.ts:22-28, packages/core/src/invoker/edge/keep-own-memberships.ts:29-34 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/edge/keep-own-memberships.ts:12-37 -->

## Where to go next

- [Check the answer of a principal resolver](check-the-answer-of-a-principal-resolver.md): the resolver side.
- [Run the principal enrichers](run-the-principal-enrichers.md): the enricher side.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
