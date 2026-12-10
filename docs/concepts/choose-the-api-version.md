# Choose the API version

<!-- page: template=flow-page/1 head=a1eff492 -->

Opening a call's session picks the API version that serves it: the requested one, else the credential's, the pin's or the head.

<!-- src: packages/core/src/invoker/stages/resolve-version.ts:35-45, packages/core/src/api-versions/resolve-version.ts:43-46 -->

Reached from: [Life of an action call](life-of-an-action-call.md), [Open an action call](open-an-action-call.md), [Check expiry and tenant entry](check-expiry-and-tenant-entry.md).

## Diagram

```mermaid
flowchart TD
  START(["A call opens its session"])
  S1{"Reaction or hook job?"}
  S2["Use the head version"]
  S3["Choose requested, credential, pin, else head"]
  S4{"Text a date of the form YYYY-MM-DD?"}
  S5{"Date not below the oldest declared?"}
  S6{"Job carrier?"}
  S7{"Request names it, or no pin?"}
  S8["Serve the pin's target version"]
  S9{"App declares the date?"}
  S10{"Date not past its sunset?"}
  S11{"Job carrier?"}
  S12{"Request names it, or no pin?"}
  S13{"Deprecated on or before today?"}
  S14["Announce the deprecation with its dates"]
  E1(["E1: core.api_version_invalid 400"])
  E2(["E2: core.api_version_retired 410"])
  E3(["E3: core.api_version_unknown 400"])
  E4(["E4: core.api_version_retired 410"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 --> E5
  S3 --> S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 -->|"no"| S6
  S5 -->|"yes"| S9
  S6 -->|"yes"| E5
  S6 -->|"no"| S7
  S7 -->|"yes"| E2
  S7 -->|"no"| S8
  S8 --> E5
  S9 -->|"no"| E3
  S9 -->|"yes"| S10
  S10 -->|"no"| S11
  S10 -->|"yes"| S13
  S11 -->|"yes"| E5
  S11 -->|"no"| S12
  S12 -->|"yes"| E4
  S12 -->|"no"| S8
  S13 -->|"yes"| S14
  S13 -->|"no"| E5
  S14 --> E5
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
| E1 | `core.api_version_invalid` | The chosen version text is not of the form `YYYY-MM-DD`. | 400 with a message that says the version is not a date of the form `YYYY-MM-DD`. | [resolve-version.test.ts](../../packages/core/src/api-versions/resolve-version.test.ts): "text that is not a date is invalid"; [api-versions.test.ts](../../packages/testing/test/kernel/api-versions.test.ts): "an unknown version is core.api_version_unknown, a malformed one core.api_version_invalid" |
| E2 | `core.api_version_retired` | The request names a version below the oldest declared date. | 410 with a message that says the version is retired. | [api-versions.test.ts](../../packages/testing/test/kernel/api-versions.test.ts): "a version below the floor is core.api_version_retired" |
| E3 | `core.api_version_unknown` | The chosen date is not declared by the app. | 400 with a message that says the app does not have this API version. | [resolve-version.test.ts](../../packages/core/src/api-versions/resolve-version.test.ts): "a date that is not a version of the app is unknown, 400 in REST"; [api-versions.test.ts](../../packages/testing/test/kernel/api-versions.test.ts): "an unknown version is core.api_version_unknown, a malformed one core.api_version_invalid" |
| E4 | `core.api_version_retired` | The request names a declared version past its sunset date. | 410 with a message that names the version and its sunset date. | [resolve-version.test.ts](../../packages/core/src/api-versions/resolve-version.test.ts): "a date below the floor, or a version past its sunset, is retired, 410 in REST" |
| E5 | `continues` | The head, the pin's target, or a version that passes every check. | No answer is sent. The call goes on to [Route the request](route-the-request.md). | `packages/core/src/api-versions/resolve-version.ts:43-46` |

<!-- src: packages/testing/test/kernel/api-versions.test.ts:62, packages/core/src/api-versions/resolve-version.ts:47-53, packages/core/src/api-versions/resolve-version.ts:55-69, packages/core/src/api-versions/resolve-version.ts:71-84, packages/core/src/invoker/stages/resolve-version.ts:46-62, packages/core/src/http/status-of-error.ts:3-7, packages/core/src/http/status-of-error.ts:16, packages/core/src/http/status-of-error.ts:21-24, packages/testing/test/kernel/api-versions.test.ts:73, packages/core/src/api-versions/resolve-version.test.ts:45, packages/core/src/api-versions/resolve-version.test.ts:50, packages/core/src/api-versions/resolve-version.test.ts:58 -->

## Steps

- **S1** A reaction or hook job takes the head version, whatever the request or the pins name.
- **S2** The head is the last date of the app.
- **S3** Requested version, else credential's version, else the scope's pin, else the head. A pin is the version that a credential or a tenant names for its calls.
- **S4** The chosen text must be a date of the form `YYYY-MM-DD`; other text is refused.
- **S5** A date below the oldest declared date is retired.
- **S6** Any other job keeps its version after a retired refusal: the request's, else the pin's, else the head, with no deprecation.
- **S7** A retired version that the request names, or that has no pin, is refused.
- **S8** A retired version that the request does not name is served at its pin's target: the credential's pin, else the tenant's or backend's.
- **S9** A date the app does not declare is unknown and refused.
- **S10** A declared version past its sunset date is retired.
- **S11** Any other job keeps its version, as in S6.
- **S12** A retired version that the request names, or that has no pin, is refused.
- **S13** The deprecation date of a declared version is compared with today's UTC date.
- **S14** The deprecation is announced with its dates. Every session stores `apiVersion` and its `deprecation`.

<!-- src: packages/core/src/invoker/stages/resolve-version.ts:35-62, packages/core/src/api-versions/resolve-version.ts:43-84, packages/core/src/invoker/open-session.ts:105-106, packages/core/src/invoker/stages/tenant-scope-of.ts:50, packages/core/src/invoker/stages/tenant-scope-of.ts:54 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/stages/resolve-version.ts:35-62 -->

## Where to go next

- [Route the request](route-the-request.md): the route of the call, once its version is settled.
- [Life of an action call](life-of-an-action-call.md): the common steps and the endings of every call.
- [Retire an API version](retire-an-api-version.md): how the pins of a retired version move.
- [Write the deprecation and sunset headers](write-the-deprecation-and-sunset-headers.md): how the deprecation dates reach the caller.
- [List the deprecation notices of a call](list-the-deprecation-notices-of-a-call.md): the notices of a call.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
