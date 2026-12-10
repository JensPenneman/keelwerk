# Start the session of a call

<!-- page: template=flow-page/1 head=a1eff492 -->

The request names its API version once; keelwerk opens a session and finds the scope, a job's, the deployment's, a backend's or a tenant's, that it addresses.

<!-- src: packages/transport-http/src/requested-version-of.ts:11-20, packages/core/src/invoker/open-session.ts:55-57, packages/core/src/invoker/stages/resolve-scope.ts:25-83 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Open an action call](open-an-action-call.md).

## Diagram

```mermaid
flowchart TD
  START(["A request reaches the session open"])
  S1{"Two different versions named?"}
  S2["Fill the carrier and open session"]
  S3{"Open signal already aborted?"}
  S4{"Job carrier?"}
  S5{"Job scope records found?"}
  S6{"Job scope is a backend or tenant?"}
  S7[["Build the scope of a backend or tenant"]]
  S8{"Job data in the job's namespace?"}
  S9{"Local socket or operator host?"}
  S10["Use the deployment scope"]
  S11{"Hostname, header or path answers?"}
  S12[["Build the scope of a backend or tenant"]]
  S13[["Resolve the credentials of a call"]]
  E1(["E1: core.validation 422"])
  E2(["E2: core.unavailable 503"])
  E3(["E3: core.not_found 404"])
  E4(["E4: core.not_found 404"])
  E5(["E5: core.not_found 404"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"yes"| E2
  S3 -->|"no"| S4
  S4 -->|"yes"| S5
  S4 -->|"no"| S9
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"yes"| S7
  S6 -->|"no"| S8
  S7 --> S8
  S8 -->|"no"| E5
  S8 -->|"yes"| S13
  S9 -->|"yes"| S10
  S9 -->|"no"| S11
  S10 --> S13
  S11 -->|"no"| E4
  S11 -->|"yes"| S12
  S12 --> S13
  S13 --> E6
  click S7 href "build-the-scope-of-a-backend-or-tenant.md"
  click S12 href "build-the-scope-of-a-backend-or-tenant.md"
  click S13 href "resolve-the-credentials-of-a-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E6 neutral
  class E1,E2,E3,E4,E5 err
  class S7,S12,S13 link
```

Links in the diagram: [Build the scope of a backend or tenant](build-the-scope-of-a-backend-or-tenant.md), [Resolve the credentials of a call](resolve-the-credentials-of-a-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.validation` | The header and the query parameter name two different versions. | 422 with one issue per version at `keelwerk-version`, and the message "The request names two API versions: A and B." | [carrier.test.ts](../../packages/transport-http/test/carrier.test.ts): "refuses a request that names two versions and names both"; [carrier.test.ts](../../packages/transport-http/test/carrier.test.ts): "refuses a parameter given twice with two versions and accepts the same one twice" |
| E2 | `core.unavailable` | The open's abort signal is already aborted. | 503: "The request was cancelled." | [open-session.test.ts](../../packages/core/src/invoker/open-session.test.ts): "a cancelled request does not open a session" |
| E3 | `core.not_found` | A job's backend or tenant record is gone, or the tenant belongs to another backend than the scope names. | 404: "The scope of this job no longer exists." | [resolve-scope.ts](../../packages/core/src/invoker/stages/resolve-scope.ts):45-50 |
| E4 | `core.not_found` | No backend or tenant answers the host, header or path. | 404: "No backend or tenant answers this request." | [invoker.test.ts](../../packages/testing/test/kernel/invoker.test.ts): "an unknown host or header value is not_found, a suspended tenant unavailable" |
| E5 | `core.not_found` | The scope of a job has no store, or its data is not in the namespace the job was taken from. | 404: "The scope of this job no longer exists." | `packages/core/src/invoker/stages/resolve-scope.ts:28` |
| E6 | `continues` | A scope is resolved and its checks pass. | No answer is sent; the call goes on to [Resolve the credentials of a call](resolve-the-credentials-of-a-call.md). | [resolve-scope.ts](../../packages/core/src/invoker/stages/resolve-scope.ts):80-83 |

<!-- src: packages/transport-http/src/requested-version-of.ts:18, packages/transport-http/src/version-conflict-of.ts:5-12, packages/core/src/invoker/open-session.ts:48-54, packages/core/src/invoker/stages/resolve-scope.ts:11-17, packages/core/src/invoker/stages/resolve-scope.ts:25-53, packages/core/src/invoker/stages/resolve-scope.ts:73-79, packages/transport-http/test/carrier.test.ts:83, packages/transport-http/test/carrier.test.ts:101, packages/core/src/invoker/open-session.test.ts:111, packages/testing/test/kernel/invoker.test.ts:78 -->

## Steps

- **S1** The version named in the `keelwerk-version` header and in the query parameter must agree; two different values are refused before any session opens. Equal values pass.
- **S2** The carrier takes the lower-case host, path and headers, the bearer token and the named version. A ticket request drops the cookie and the authorization header.
- **S3** The open runs with the request's abort signal. A signal that is already aborted refuses the open before any stage runs.
- **S4** The scope is resolved first, before the principal. A job carrier is checked first.
- **S5** A job's scope names a deployment, a backend or a tenant; a backend or tenant is looked up in the directory.
- **S6** A deployment scope needs no further build; a backend or tenant scope is built on the linked page.
- **S7** The job's backend or tenant is built into a scope; a suspended or unreachable one is refused there.
- **S8** The scope's store must exist and hold the namespace the job was taken from; otherwise the scope is gone.
- **S9** The operator socket, or an operator token sent to an operator host, passes here.
- **S10** The session takes the deployment scope, of app `core`, with `resolvedBy` set to `local`.
- **S11** Other carriers run the tenant resolvers in the order the deployment configures; by default only the hostname resolver runs. A path tenant must be a known `tnt` TypeID.
- **S12** The tenant resolvers' backend or tenant is built into a scope. A tenant reached by path keeps its `tenantPrefix`.
- **S13** The session keeps the scope and goes on to the credentials.

<!-- src: packages/transport-http/src/requested-version-of.ts:11-20, packages/transport-http/src/serve-request.ts:237-238, packages/transport-http/src/fill-carrier.ts:28-63, packages/transport-http/src/fill-carrier.ts:37-41, packages/core/src/invoker/open-session.ts:48-57, packages/core/src/invoker/stages/resolve-scope.ts:25-83, packages/core/src/invoker/edge/at-operator-host.ts:22-28, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:28-76, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:112-137, packages/core/src/invoker/invoker-env.ts:69 -->

## Settings and limits

- `operatorTokens` and `operatorHosts` are invoker options: an operator token counts at a host only when both are set and the host is in `operatorHosts`.

<!-- src: packages/core/src/invoker/edge/at-operator-host.ts:22-28 -->

## Where to go next

- [Build the scope of a backend or tenant](build-the-scope-of-a-backend-or-tenant.md): the checks of a resolved backend or tenant.
- [Find the tenant of a request](find-the-tenant-of-a-request.md): the tenant resolvers by host name, header and path.
- [Perform the effects of a resolver](perform-the-effects-of-a-resolver.md): the jobs a resolver's effects store once the principal is known.
- [Resolve the credentials of a call](resolve-the-credentials-of-a-call.md): the caller's principal, once the scope is known.
- [Life of an action call](life-of-an-action-call.md): every stage of a call, in order.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
