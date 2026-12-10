# Find the tenant of a request

<!-- page: template=flow-page/1 head=a1eff492 -->

The deployment's tenant resolvers name the backend and tenant of a request by its host name, a header or a `/t/` path prefix.

<!-- src: packages/core/src/invoker/edge/apply-tenant-resolvers.ts:101-138, packages/core/src/invoker/edge/tenant-path-of.ts:1-14 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Start the session of a call](start-the-session-of-a-call.md).

## Diagram

```mermaid
flowchart TD
  START(["The open resolves the scope"])
  S1{"Path resolver and a /t/ path?"}
  S2{"Host or header resolver matches?"}
  S3{"Path segment is a tenant TypeID?"}
  S4{"Tenant and its backend known?"}
  S5{"Other resolvers agree with the path?"}
  E1(["E1: continues"])
  E2(["E2: core.not_found 404"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.not_found 404"])
  E5(["E5: core.not_found 404"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| S2
  S1 -->|"yes"| S3
  S2 -->|"yes"| E1
  S2 -->|"no"| E2
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E6 neutral
  class E2,E3,E4,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | Without a path match, the first resolver in deployment order that names a known backend or tenant answers. | No answer is sent here; the open builds the scope of that backend or tenant, resolved by `hostname` or `header`. | [apply-tenant-resolvers.ts](../../packages/core/src/invoker/edge/apply-tenant-resolvers.ts):121-125 |
| E2 | `core.not_found` | No resolver names a known backend or tenant. | 404: "No backend or tenant answers this request." | [resolve-scope.ts](../../packages/core/src/invoker/stages/resolve-scope.ts):73-79 |
| E3 | `core.not_found` | The path segment is not a tenant TypeID, is empty, or is a stored uuid. | 404: "No backend or tenant answers this request." | [apply-tenant-resolvers.test.ts](../../packages/core/src/invoker/edge/apply-tenant-resolvers.test.ts): "the stored uuid or another spelling of a known tenant in the path names nothing" |
| E4 | `core.not_found` | The tenant is unknown, or its backend does not exist. | 404: "No backend or tenant answers this request." | [apply-tenant-resolvers.test.ts](../../packages/core/src/invoker/edge/apply-tenant-resolvers.test.ts): "an unknown, empty or malformed path tenant is refused whatever the other resolvers match" |
| E5 | `core.not_found` | A listed host or header resolver names another backend, or another tenant, than the path. | 404: "No backend or tenant answers this request." | [apply-tenant-resolvers.test.ts](../../packages/core/src/invoker/edge/apply-tenant-resolvers.test.ts): "a path that names another tenant than the host name is refused, in either deployment order"; [apply-tenant-resolvers.test.ts](../../packages/core/src/invoker/edge/apply-tenant-resolvers.test.ts): "a path that names another tenant than the header, or a tenant of another backend, is refused" |
| E6 | `continues` | The path names a known tenant and no other resolver disagrees. | No answer is sent here; the open builds the tenant's scope, resolved by `path`, and keeps the prefix as sent. | [apply-tenant-resolvers.test.ts](../../packages/core/src/invoker/edge/apply-tenant-resolvers.test.ts): "a path names its tenant by TypeID only and reports the prefix as sent" |

<!-- src: packages/core/src/invoker/edge/apply-tenant-resolvers.ts:121-126, packages/core/src/invoker/stages/resolve-scope.ts:72-79, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:128-129, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:130-131, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:132-136, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:137, packages/core/src/invoker/edge/apply-tenant-resolvers.test.ts:82, packages/core/src/invoker/edge/apply-tenant-resolvers.test.ts:134, packages/core/src/invoker/edge/apply-tenant-resolvers.test.ts:121, packages/core/src/invoker/edge/apply-tenant-resolvers.test.ts:127, packages/core/src/invoker/edge/apply-tenant-resolvers.test.ts:73 -->

## Steps

- **S1** The path counts only when a `path` resolver is listed and the request path starts with `/t/`. The prefix is `/t/<segment>`, up to the next `/` or the end, taken as sent with no percent-decoding.
- **S2** The resolvers run in deployment order. A `hostname` resolver looks up the normalised host in the domain directory. A `header` resolver reads the tenant header, and the backend header when one is set. A `scopeKey` resolver never matches here. A resolver whose input is absent or names nothing known passes to the next.
- **S3** The segment must be a tenant TypeID, `tnt_` and the id in lower case.
- **S4** The directory must know the tenant, and the tenant's backend must exist.
- **S5** Every other listed resolver that names a scope must name the same backend, and the same tenant when it names one.

<!-- src: packages/core/src/invoker/edge/apply-tenant-resolvers.ts:117-120, packages/core/src/invoker/edge/tenant-path-of.ts:10-13, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:44-78, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:128-129, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:32-42, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:80-87, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:132-136 -->

## Settings and limits

- The `tenantResolution` option of the invoker lists the resolvers; it defaults to the single resolver `hostname`.

<!-- src: packages/core/src/invoker/invoker-env.ts:69 -->

## Where to go next

- [Start the session of a call](start-the-session-of-a-call.md): the open that calls this flow.
- [Build the scope of a backend or tenant](build-the-scope-of-a-backend-or-tenant.md): what follows a match.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
