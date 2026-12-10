# Check the placement and API version of a create

<!-- page: template=flow-page/1 head=a1eff492 -->

Before a backend or tenant is created, the placement must exist and host the app, and a named API version must belong to the app.

<!-- src: packages/core/src/runtime/create-control-path.ts:51-65 -->

Reached from: [Create a backend in the runtime](create-a-backend-in-the-runtime.md), [Create a tenant in the runtime](create-a-tenant-in-the-runtime.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A create names a placement and an API version"])
  S1{"The deployment has this placement?"}
  S2{"The placement lists its apps?"}
  S3{"The app is in that list?"}
  S4{"A version is named and the app declares versions?"}
  S5{"The version is one of them?"}
  E1(["E1: core.validation 422"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.validation 422"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S4
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| E4
  S5 -->|"no"| E3
  S5 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E4 neutral
  class E1,E2,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | The deployment has no placement of that name. | 422: `The deployment has no placement "<name>".` | [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "a backend name is unique, a placement and an app must exist" |
| E2 | `core.validation` | The placement lists its apps and the app is not among them. | 422: `Placement "<name>" does not host app "<app>".` | none |
| E3 | `core.validation` | A version is named, the app declares versions and the version is not one of them. | 422: `"<version>" is not an API version of "<app>".` | none |
| E4 | `continues` | The placement hosts the app and the version is fine or not named. | No answer is sent here; the create goes on. | none |

<!-- src: packages/core/src/runtime/create-control-path.ts:51-59, packages/core/src/runtime/create-control-path.ts:60-65, packages/testing/test/kernel/runtime-boot.test.ts:93 -->

## Steps

- **S1** The name must be a placement the deployment defines itself. A name such as `toString` is no placement.
- **S2** A placement may carry an `apps` list. Without a list, it hosts every app.
- **S3** The app id must be in that list.
- **S4** The check of the version runs only when a version is named and the app declares API versions (`api.dates`).
- **S5** The version is compared with the declared dates as text.
- A backend always names a placement. A tenant names one to override its backend's; without one, the tenant takes the backend's placement and no placement check runs for the tenant.

<!-- src: packages/core/src/runtime/create-control-path.ts:51-59, packages/core/src/runtime/create-control-path.ts:60-65, packages/core/src/runtime/create-control-path.ts:162-163, packages/core/src/runtime/create-control-path.ts:222-223 -->

## Settings and limits

The placements come from the deployment definition (`placements`); an app's API versions come from its `api` declaration.

<!-- src: packages/core/src/runtime/deployment-definition.ts:45-48, packages/core/src/runtime/create-control-path.ts:61 -->

## Where to go next

- [Create a backend in the runtime](create-a-backend-in-the-runtime.md): the backend create that runs this check.
- [Create a tenant in the runtime](create-a-tenant-in-the-runtime.md): the tenant create that runs it.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
