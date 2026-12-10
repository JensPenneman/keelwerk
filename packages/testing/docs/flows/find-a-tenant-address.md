# Find a tenant address

<!-- page: template=flow-page/1 head=a1eff492 -->

A replay check finds where a tenant of a started runtime keeps its data: its namespace and its tenant scope.

<!-- src: packages/testing/src/replay/tenant-address.ts:6-35 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Check a recorded command](check-a-recorded-command.md).

## Diagram

```mermaid
flowchart TD
  START(["A check calls tenantAddress"])
  S1{"Is the tenant found?"}
  S2["Build the namespace and the scope"]
  E1(["E1: refused at set-up"])
  E2(["E2: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result              | When                                                                      | The caller receives                                                                                         | Proved by                                             |
| --- | ------------------- | ------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| E1  | `refused at set-up` | The name given matches no tenant of the runtime, or the runtime has none. | An `Error`: "The test runtime has no tenant" and the name, or `(any)` when none was given, and a full stop. | `packages/testing/src/replay/tenant-address.ts:23-25` |
| E2  | `ok`                | The tenant is found.                                                      | The tenant, the namespace of the runtime and the scope: level `tenant`, the backend id and the tenant id.   | `packages/testing/src/replay/tenant-address.ts:26-34` |

<!-- src: packages/testing/src/replay/tenant-address.ts:23-34 -->

## Steps

- **S1** The tenant is the one named, or the first tenant of the runtime when no name is given.
- **S2** The namespace is the one the runtime provisioned for the app; the ids come from the runtime.

<!-- src: packages/testing/src/replay/tenant-address.ts:13-34 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/testing/src/replay/tenant-address.ts:17-34 -->

## Where to go next

- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
