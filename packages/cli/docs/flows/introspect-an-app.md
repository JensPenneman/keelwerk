# Introspect an app

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer reads the surface of the app as a tree, or lists its modules, actions, one entity, rules and extensions.

<!-- src: packages/cli/src/commands/introspect/introspect-routes.ts:1-34, packages/cli/src/commands/introspect/introspect-summary.ts:1-44, packages/cli/src/commands/introspect/introspect-entity.ts:1-47, packages/cli/src/commands/introspect/introspect-composition-command.ts:1-36 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs introspect"])
  S1["Choose the subcommand"]
  S2{"Entity is found?"}
  S3{"Deployment accepts the call?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: passed through"])
  E3(["E3: ok exit 0"])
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
  class START neutral
  class E3 ok
  class E1,E2 err
```

## Endings

| End | Result           | When                                       | The caller receives                           | Proved by                                                                                                                                                     |
| --- | ---------------- | ------------------------------------------ | --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`    | No entity has the given reference.         | Exit 2.                                       | none                                                                                                                                                          |
| E2  | `passed through` | The deployment refuses `core.composition`. | The exit code of the error kind.              | none                                                                                                                                                          |
| E3  | `ok`             | The subcommand succeeds.                   | Exit 0 and the tree in text, or rows as data. | [call-live.test.ts](../../test/call-live.test.ts): "once the control path made them, the same CLI lists them with a called action and introspects the tenant" |

<!-- src: packages/cli/src/commands/introspect/introspect-routes.ts:1-34, packages/cli/src/commands/introspect/introspect-summary.ts:1-44, packages/cli/src/commands/introspect/introspect-entity.ts:1-47, packages/cli/src/commands/introspect/introspect-composition-command.ts:1-36, packages/cli/test/call-live.test.ts:1-134 -->

## Steps

- **S1** Without a subcommand the tree is printed. `modules`, `actions` and `entity <ref>` read the loaded surface. `policies` and `extensions` ask the deployment with `core.composition`. `diff` compares surfaces.
- **S2** `entity` finds the entity by reference in the surface and prints its fields with kind and optional marker.
- **S3** Only `policies` and `extensions` call the deployment.

<!-- src: packages/cli/src/commands/introspect/introspect-routes.ts:1-34, packages/cli/src/commands/introspect/introspect-summary.ts:1-44, packages/cli/src/commands/introspect/introspect-entity.ts:1-47, packages/cli/src/commands/introspect/introspect-composition-command.ts:1-36 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/introspect/introspect-routes.ts:1-34, packages/cli/src/commands/introspect/introspect-summary.ts:1-44, packages/cli/src/commands/introspect/introspect-entity.ts:1-47, packages/cli/src/commands/introspect/introspect-composition-command.ts:1-36 -->

## Where to go next

- [Compare API surfaces](compare-api-surfaces.md): the subcommand `diff`.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
