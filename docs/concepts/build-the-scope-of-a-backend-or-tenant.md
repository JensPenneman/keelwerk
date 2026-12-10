# Build the scope of a backend or tenant

<!-- page: template=flow-page/1 head=a1eff492 -->

A resolved backend or tenant becomes the scope of a call once it is active, its app is served and its placement is connected.

<!-- src: packages/core/src/invoker/stages/tenant-scope-of.ts:31-64 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Start the session of a call](start-the-session-of-a-call.md), [Check expiry and tenant entry](check-expiry-and-tenant-entry.md).

## Diagram

```mermaid
flowchart TD
  START(["A backend or tenant is resolved"])
  S1{"Backend active?"}
  S2{"Tenant active, if one is named?"}
  S3{"App served by this process?"}
  S4{"Placements connected to this process?"}
  S5["Pin the scope's API version"]
  E1(["E1: core.unavailable 503"])
  E2(["E2: core.unavailable 503"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: core.unavailable 503"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unavailable` | The resolved backend is not active. | 503: "The backend is suspended." | none |
| E2 | `core.unavailable` | The resolved tenant is not active. | 503: "The tenant is suspended." | [tenant-entry.test.ts](../../packages/testing/test/kernel/tenant-entry.test.ts): "a suspended tenant is unavailable"; [invoker.test.ts](../../packages/testing/test/kernel/invoker.test.ts): "an unknown host or header value is not_found, a suspended tenant unavailable" |
| E3 | `core.unavailable` | The app of the backend is not served by this process. | 503: `App "<id>" is not served by this process.` | none |
| E4 | `core.unavailable` | The placement of the backend or of the tenant is not connected to this process. | 503 and a message that names the placement and says it is not connected to this process. | none |
| E5 | `continues` | Every check passes. | No answer is sent; the scope goes back to the page that built it. | none |

<!-- src: packages/core/src/invoker/stages/tenant-scope-of.ts:37-38, packages/core/src/invoker/stages/tenant-scope-of.ts:39, packages/core/src/invoker/invoker-env.ts:81-89, packages/core/src/invoker/stages/tenant-scope-of.ts:19-22, packages/core/src/invoker/stages/tenant-scope-of.ts:41, packages/core/src/invoker/stages/tenant-scope-of.ts:59, packages/testing/test/kernel/tenant-entry.test.ts:104, packages/testing/test/kernel/invoker.test.ts:78 -->

## Steps

- **S1** A backend whose status is not `active` is refused as suspended, before the tenant is looked at.
- **S2** A tenant whose status is not `active` is refused as suspended. A backend scope has no tenant and skips this check.
- **S3** The app the backend runs must be one this process serves.
- **S4** The placement of the backend is checked, then the placement of the tenant; each must be connected to this process.
- **S5** A tenant scope pins its own `apiVersion`, else the backend's; a backend scope pins the backend's.

<!-- src: packages/core/src/invoker/stages/tenant-scope-of.ts:37-64 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/stages/tenant-scope-of.ts:31-64 -->

## Where to go next

- [Start the session of a call](start-the-session-of-a-call.md): the page that builds the scope of a resolved tenant.
- [Check expiry and tenant entry](check-expiry-and-tenant-entry.md): the page that builds the scope of an operator's tenant entry.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
