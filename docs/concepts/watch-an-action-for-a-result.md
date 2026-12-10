# Watch an action for a result

<!-- page: template=flow-page/1 head=a1eff492 -->

The live kernel finds the `watch` action of an entity, the registered one or the one keelwerk builds, and decides and authorizes under it.

<!-- src: packages/core/src/invoker/watch-action-of.ts:7-21, packages/core/src/invoker/create-live-kernel.ts:70 -->

Reached from: [Build the live view of a plan](build-the-live-view-of-a-plan.md).

## Diagram

```mermaid
flowchart TD
  START(["A live kernel needs a watch action"])
  S1{"A watch action is registered?"}
  S2["Build the entity's generated watch"]
  E1(["E1: ok"])
  E2(["E2: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The registry holds an action `<entity>.watch`. | That entry, unchanged. | [generated-action-entry.test.ts](../../packages/core/src/registry/generated-action-entry.test.ts): "a registered watch is the one the kernel uses" |
| E2 | `ok` | The registry holds none. | An entry equal to the registered one but for its schemas, which accept anything. | [generated-action-entry.test.ts](../../packages/core/src/registry/generated-action-entry.test.ts): "the kernel's watch entry equals the registered one but for the schemas" |

<!-- src: packages/core/src/invoker/watch-action-of.ts:13-20, packages/core/src/registry/generated-action-entry.test.ts:24, packages/core/src/registry/generated-action-entry.test.ts:41 -->

## Steps

- **S1** The entry is looked up by `<entity ref>.watch` in the app's registry.
- **S2** The entry comes from the same function the registry uses for a generated action, with the app's API versions and no execution limits. It decides and authorizes only: the subscription parses its own input, so nothing validates against its schemas.

<!-- src: packages/core/src/invoker/watch-action-of.ts:7-20 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/watch-action-of.ts:13-20 -->

## Where to go next

- [Build the live view of a plan](build-the-live-view-of-a-plan.md): the view that decides under this action.
- [Call through the edge](call-through-the-edge.md): the transport the rules judge under.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
