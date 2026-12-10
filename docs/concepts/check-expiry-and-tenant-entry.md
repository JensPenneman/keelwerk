# Check expiry and tenant entry

<!-- page: template=flow-page/1 head=a1eff492 -->

An expired principal is refused, and an operator's tenant marker needs a fresh entry into that tenant.

<!-- src: packages/core/src/invoker/open-session.ts:58-71, packages/core/src/invoker/edge/apply-tenant-entry.ts:23-32 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Resolve the credentials of a call](resolve-the-credentials-of-a-call.md).

## Diagram

```mermaid
flowchart TD
  START(["The open has resolved the principal"])
  S1{"Principal's expiry at or before now?"}
  S2{"Stream ticket on a fresh open?"}
  S3{"Operator on local scope with marker?"}
  S4{"Marker and backend header well formed?"}
  S5{"Tenant known and of the named backend?"}
  S6{"Tenant's backend exists?"}
  S7[["Build the scope of a backend or tenant"]]
  S8{"Fresh tenant entry of this operator?"}
  E1(["E1: core.ticket_invalid 401"])
  E2(["E2: core.unauthenticated 401"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.not_found 404"])
  E5(["E5: core.not_found 404"])
  E6(["E6: core.tenant_not_entered 403"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 -->|"yes"| E1
  S2 -->|"no"| E2
  S3 -->|"no"| E7
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| E4
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 --> S8
  S8 -->|"no"| E6
  S8 -->|"yes"| E7
  click S7 href "build-the-scope-of-a-backend-or-tenant.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E1,E2,E3,E4,E5,E6 err
  class S7 link
```

Links in the diagram: [Build the scope of a backend or tenant](build-the-scope-of-a-backend-or-tenant.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.ticket_invalid` | A stream ticket is expired on a fresh open. | 401: "The stream ticket is not valid." | none |
| E2 | `core.unauthenticated` | The principal's expiry is at or before now. | 401: "The credentials were not accepted." on a fresh open; "The session expired." on a revalidation or a job. | [open-session-expiry.test.ts](../../packages/core/src/invoker/open-session-expiry.test.ts): "the refusal of a fresh open is the one the resolvers give for a credential that is not accepted"; [open-session-expiry.test.ts](../../packages/core/src/invoker/open-session-expiry.test.ts): "a revalidation %s" |
| E3 | `core.not_found` | The operator's tenant marker or backend header is malformed. | 404: "The tenant does not exist." | [tenant-entry.test.ts](../../packages/testing/test/kernel/tenant-entry.test.ts): "an unknown or malformed tenant is not found" |
| E4 | `core.not_found` | The tenant is unknown, or belongs to another backend than the backend header names. | 404: "The tenant does not exist." | [tenant-entry.test.ts](../../packages/testing/test/kernel/tenant-entry.test.ts): "an unknown or malformed tenant is not found"; [tenant-entry.test.ts](../../packages/testing/test/kernel/tenant-entry.test.ts): "a backend header naming another backend is not found" |
| E5 | `core.not_found` | The tenant's backend does not exist. | 404: "The tenant does not exist." | none |
| E6 | `core.tenant_not_entered` | The operator has no fresh entry for the tenant, once its scope is built. | 403: "Enter the tenant first (core.tenant.enter)." | [tenant-entry.test.ts](../../packages/testing/test/kernel/tenant-entry.test.ts): "a marker without an entry is core.tenant_not_entered"; [tenant-entry.test.ts](../../packages/testing/test/kernel/tenant-entry.test.ts): "an entry older than 12 hours does not count, a newer one does" |
| E7 | `continues` | The expiry passes and the tenant marker, if applied, is fresh. | No answer is sent; the open goes on to [Choose the API version](choose-the-api-version.md). | none |

<!-- src: packages/core/src/invoker/open-session.ts:67, packages/core/src/invoker/open-session.ts:68-70, packages/core/src/invoker/stages/credentials-refused.ts:9-11, packages/core/src/invoker/open-session.ts:68-69, packages/core/src/invoker/edge/apply-tenant-entry.ts:36-44, packages/core/src/invoker/edge/apply-tenant-entry.ts:50-56, packages/core/src/invoker/edge/apply-tenant-entry.ts:45, packages/core/src/invoker/edge/apply-tenant-entry.ts:57, packages/core/src/invoker/open-session-expiry.test.ts:233, packages/core/src/invoker/open-session-expiry.test.ts:200, packages/testing/test/kernel/tenant-entry.test.ts:53, packages/testing/test/kernel/tenant-entry.test.ts:80, packages/testing/test/kernel/tenant-entry.test.ts:94, packages/testing/test/kernel/tenant-entry.test.ts:119 -->

## Steps

- **S1** The expiry is compared with the clock once, right after the principal is resolved; at or before now it is refused. The session keeps the expiry.
- **S2** An expired stream ticket is refused on a fresh open (E1). Any other expired principal is refused as E2.
- **S3** The operator tenant marker applies only when the request carries `x-keelwerk-tenant`, the scope resolved `local`, and the principal is an operator. Otherwise the scope is returned unchanged (E7).
- **S4** The marker is parsed as a `tnt` TypeID, the optional `x-keelwerk-backend` header as a `bknd` TypeID; a malformed one is refused as E3.
- **S5** A tenant that is unknown, or belongs to another backend than the `x-keelwerk-backend` header names, is refused as E4.
- **S6** A tenant whose backend does not exist is refused as E5.
- **S7** The tenant's scope is built, resolved as `local`, before the entry is looked at; the linked page lists its refusals.
- **S8** A fresh entry is a record, from the invoker's `tenantEntry` option, that this operator entered this tenant within 12 hours. Without one: E6.

<!-- src: packages/core/src/invoker/open-session.ts:58-62, packages/core/src/invoker/open-session.ts:111, packages/core/src/invoker/open-session.ts:159-168, packages/core/src/invoker/open-session.ts:67-70, packages/core/src/invoker/edge/apply-tenant-entry.ts:23-32, packages/core/src/invoker/edge/apply-tenant-entry.ts:33-38, packages/core/src/invoker/edge/apply-tenant-entry.ts:39-44, packages/core/src/invoker/edge/apply-tenant-entry.ts:43-57, packages/core/src/invoker/stages/tenant-scope-of.ts:31-64, packages/core/src/core-module/tenant-entry-window-ms.ts:1-2 -->

## Settings and limits

- A tenant entry counts for 12 hours; an older entry does not count.

<!-- src: packages/core/src/core-module/tenant-entry-window-ms.ts:1-2, packages/core/src/invoker/edge/apply-tenant-entry.ts:47-49 -->

## Where to go next

- [Choose the API version](choose-the-api-version.md): the version the open runs under.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
