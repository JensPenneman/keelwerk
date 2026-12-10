# Create a tenant row

<!-- page: template=flow-page/1 head=a1eff492 -->

`createTenant` writes a tenant row through `core.tenant.create`, and the same unit writes one domain row for each host name of the tenant.

<!-- src: packages/core/src/control/create-tenant.ts:16-40, packages/core/src/core-module/reactions/sync-domains.ts:6-14 -->

Reached from: [Create a tenant in the runtime](create-a-tenant-in-the-runtime.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["createTenant is called"])
  S1["Collect the values of the input"]
  S2[["Run a control command"]]
  S3{"A host name is held by another tenant?"}
  S4{"The write path accepts the unit?"}
  E1(["E1: core.conflict 409"])
  E2(["E2: ok 200"])
  E3(["E3: passed through"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"yes"| E1
  S3 -->|"no"| S4
  S4 -->|"yes"| E2
  S4 -->|"no"| E3
  click S2 href "run-a-control-command.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E2 ok
  class E1 err
  class S2 link
```

Links in the diagram: [Run a control command](run-a-control-command.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.conflict` | A host name of `domains` already has a `core.domain` row of another tenant. | 409: `The host name <name> belongs to another tenant.` The tenant row is not kept, because the same unit fails. | [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "a host name another tenant holds fails the creating unit with conflict, and the first tenant keeps it" |
| E2 | `ok` | The write path accepts the create, or the command id already has a receipt and it replays. | 200 with `id` and `replayed`; `replayed` is true when the receipt answered. | [runtime-boot.test.ts](../../packages/testing/test/kernel/runtime-boot.test.ts): "an operator creates a backend and a tenant in process and the fixture command runs in the new tenant at once" |
| E3 | `passed through` | The write path throws for another reason. | The error of the write path, unchanged. | none |

<!-- src: packages/core/src/core-module/reactions/reconcile-domains.ts:31-36, packages/core/src/control/run-control-create.ts:84-98, packages/core/src/control/create-tenant.ts:34-39, packages/testing/test/kernel/runtime-boot.test.ts:33, packages/testing/test/kernel/runtime-boot.test.ts:67 -->

## Steps

- **S1** The values are `backendId` and `name`, plus `domains`, `placement` and `apiVersion` when given. The receipt's fingerprint covers these values; no secret is involved.
- **S2** The create runs as `core.tenant.create` in the deployment scope, marked as the control path. With `replay` set, a live receipt may only replay.
- **S3** The reaction `core.syncDomains` runs inline in the unit of the new tenant. It lowercases each name, drops the port and the trailing dot, and creates one `core.domain` row. A name the tenant holds already gets no new row.
- **S4** The write path writes the tenant row, its events and the domain rows together, or none of them.

<!-- src: packages/core/src/control/create-tenant.ts:27-39, packages/core/src/control/run-control-create.ts:42-83, packages/core/src/core-module/reactions/sync-domains.ts:10-14, packages/core/src/core-module/reactions/reconcile-domains.ts:19-45, packages/testing/test/kernel/core-tenant-actions.test.ts:100, packages/core/src/core-module/normalize-host.ts:9-19 -->

## Settings and limits

- `domains`: optional list of host names; each must be a valid host name and unique across tenants.
- `placement`: optional; the default is the placement of the backend.

<!-- src: packages/core/src/control/create-tenant.ts:6-14, packages/core/src/core-module/reactions/reconcile-domains.ts:16-17 -->

## Where to go next

- [Create a tenant in the runtime](create-a-tenant-in-the-runtime.md): the checks before and the hooks after this write.
- [Run a control command](run-a-control-command.md): the write path of the create.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
