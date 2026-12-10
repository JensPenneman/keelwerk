# Find departed scopes

<!-- page: template=flow-page/1 head=a1eff492 -->

The restore check asks which scope ids the directory does not place in a namespace, so it leaves their marks alone.

<!-- src: packages/core/src/runtime/departed-scopes.ts:4-11, packages/core/src/runtime/decide-namespace.ts:68-83 -->

Reached from: [Rebuild a scope](rebuild-a-scope.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["The restore check lists vanished marks"])
  S1{"Id is the deployment id?"}
  S2{"Namespace is the control namespace?"}
  S3{"Directory holds a backend with the id?"}
  S4{"Backend lives in this namespace?"}
  S5{"Directory holds a tenant in this namespace?"}
  S6["Add the id to the departed set"]
  S7["Leave the id out"]
  E1(["E1: continues"])
  E2(["E2: passed through"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 -->|"no"| S6
  S2 -->|"yes"| S7
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 -->|"no"| S6
  S4 -->|"yes"| S7
  S5 -->|"no"| S6
  S5 -->|"yes"| S7
  S6 --> E1
  S7 --> E1
  S3 -->|"lookup fails"| E2
  S5 -->|"lookup fails"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | Every id is judged, one after the other. | No HTTP answer. The set of departed ids; the restore check drops their marks and logs the count. | [departed-scopes.test.ts](../../packages/core/src/runtime/departed-scopes.test.ts): "a tenant or backend placed elsewhere, an unknown id and the deployment id in an app namespace are departed"; "a tenant or backend placed here, and the deployment id in the control namespace, are kept" |
| E2 | `passed through` | A directory lookup fails. | No HTTP answer. The error is not caught, so the start fails like any other failure of the check. | [departed-scopes.test.ts](../../packages/core/src/runtime/departed-scopes.test.ts): "a lookup that fails is not caught" |

<!-- src: packages/core/src/runtime/departed-scopes.ts:12-34, packages/core/src/runtime/decide-namespace.ts:68-83, packages/core/src/runtime/departed-scopes.test.ts:32, packages/core/src/runtime/departed-scopes.test.ts:42, packages/core/src/runtime/departed-scopes.test.ts:61 -->

## Steps

- **S1** A mark names a scope. The deployment id is the first case.
- **S2** The deployment id is departed in any namespace except the control namespace.
- **S3** A backend record found in the directory settles the id; its namespace decides.
- **S4** A backend whose record names another namespace is departed.
- **S5** Without a backend, a tenant record in this namespace keeps the id. A tenant in another namespace, or an id with no record, is departed.
- **S6** A departed scope lives elsewhere or was removed, so its missing counter row is no sign of a lost restore.
- **S7** The mark of a scope that is not departed goes on to the epoch decision.

<!-- src: packages/core/src/runtime/departed-scopes.ts:4-11, packages/core/src/runtime/departed-scopes.ts:20-23, packages/core/src/runtime/departed-scopes.ts:25-28, packages/core/src/runtime/departed-scopes.ts:30-31, packages/core/src/runtime/decide-namespace.ts:68-92 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/runtime/departed-scopes.ts:12-34 -->

## Where to go next

- [Rebuild a scope](rebuild-a-scope.md): rebuild the chain entities of one scope.
- [Hold and restore a backend](hold-and-restore-a-backend.md): the hold of a backend.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
