# Build an effect value

<!-- page: template=flow-page/1 head=a1eff492 -->

A decision calls an effect part declared with `defineEffect` to ask for an outside side effect by value; a part that no module mounts is refused.

<!-- src: packages/core/src/dsl/define-effect.ts:57-81, packages/core/src/dsl/ref-of.ts:7-17 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Define an app from definers](define-an-app-from-definers.md).

## Diagram

```mermaid
flowchart TD
  START(["A decision calls an effect part"])
  S1{"The effect is mounted by a module?"}
  S2{"Is the continuation absent or mounted?"}
  S3["Freeze the effect value"]
  E1(["E1: core.internal"])
  E2(["E2: core.internal"])
  E3(["E3: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 --> E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
```

## Endings

`defineEffect` itself refuses nothing: it returns the effect part. The refusal comes when a decision calls the part, as a thrown `KeelwerkError` with kind `internal`.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The effect part has no reference, because no module literal mounts it. | A throw: "An effect names a part that no module mounts, so it has no reference." | `packages/core/src/dsl/ref-of.ts:11-14` |
| E2 | `core.internal` | `continueWith` names an action part that no module mounts. | The same throw, as the continuation has no reference. | `packages/core/src/dsl/ref-of.ts:11-14` |
| E3 | `ok` | The effect and its continuation have references. | A frozen value with `kind: 'external'`, `type`, `input`, and the options that were given. | [effect-constructors.test.ts](../../packages/core/src/dsl/effect-constructors.test.ts): "an external effect carries its type, input and continuation by reference" |

<!-- src: packages/core/src/dsl/define-effect.ts:68-81, packages/core/src/dsl/ref-of.ts:7-17, packages/core/src/dsl/effect-constructors.test.ts:131 -->

## Steps

- **S1** `defineModule` gives each effect it mounts a reference such as `hooks.post`. The reference becomes the `type` of the effect value. A part that was never mounted has none.
- **S2** `continueWith` is stored as the reference of the action that receives the result. A reference given as a string is used as it is.
- **S3** The value holds `input`, and `with`, `key`, `runAt` and `deadline` when given. Options left out are absent. The value cannot be changed.
- A part is stamped when its module is defined; see [Define an app from definers](define-an-app-from-definers.md).

<!-- src: packages/core/src/dsl/stamp-refs.ts:42-47, packages/core/src/dsl/ref-of.ts:7-17, packages/core/src/dsl/define-effect.ts:68-81 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/dsl/define-effect.ts:68-81 -->

## Where to go next

- [Define an app from definers](define-an-app-from-definers.md): how a module's parts get their references.
- [Perform the effects of a decision](perform-the-effects-of-a-decision.md): what happens to the value once the decision returns it.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
