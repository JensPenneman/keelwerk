# List the deprecation notices of a call

<!-- page: template=flow-page/1 head=a1eff492 -->

A transport asks for the deprecation notices of a call: first the one for the session's API version, then the one for the action, when its deprecation has begun.

<!-- src: packages/core/src/api-versions/deprecations-of.ts:12-43, packages/core/src/api-versions/deprecated-from.ts:10-14 -->

Reached from: [Choose the API version](choose-the-api-version.md), [Write the deprecation and sunset headers](write-the-deprecation-and-sunset-headers.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A transport asks for the notices of a call"])
  S1{"Session carries a deprecation?"}
  S2{"Action deprecated and begun today?"}
  S3{"Action deprecated and begun today?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: ok"])
  E4(["E4: ok"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S3
  S2 -->|"yes"| E1
  S2 -->|"no"| E2
  S3 -->|"yes"| E3
  S3 -->|"no"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4 ok
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `ok` | The session is deprecated and the action's deprecation has begun. | Two notices: the version notice with its `apiVersion`, `at` and `sunset`, then the action notice. | [deprecations-of.test.ts](../../packages/core/src/api-versions/deprecations-of.test.ts): "an action deprecated from a date that has come adds an action notice after it" |
| E2 | `ok` | The session is deprecated and the action is not deprecated, or its `at` is after today. | One notice: the version notice. | [deprecations-of.test.ts](../../packages/core/src/api-versions/deprecations-of.test.ts): "a deprecated session gives one version notice with its dates" |
| E3 | `ok` | The session carries no deprecation, or there is no session, and the action's deprecation has begun. | One notice: the action notice with its `action` ref, and `at` and `sunset` when declared. An action deprecated without `at` is announced at once and carries no date. | [deprecations-of.test.ts](../../packages/core/src/api-versions/deprecations-of.test.ts): "an action deprecated without at is announced at once, without a date"; "without a session only action notices" |
| E4 | `ok` | Neither applies. | An empty list. | [deprecations-of.test.ts](../../packages/core/src/api-versions/deprecations-of.test.ts): "an action whose at is later, or that is not deprecated, gives none" |

<!-- src: packages/core/src/api-versions/deprecations-of.ts:23-42, packages/core/src/api-versions/deprecated-from.ts:10-14, packages/core/src/api-versions/deprecations-of.test.ts:16, packages/core/src/api-versions/deprecations-of.test.ts:10, packages/core/src/api-versions/deprecations-of.test.ts:35, packages/core/src/api-versions/deprecations-of.test.ts:45, packages/core/src/api-versions/deprecations-of.test.ts:27 -->

## Steps

- **S1** The version notice exists when the session's `deprecation` is set. It is set when the chosen version is deprecated and today is on or after its deprecation date.
- **S2** An action deprecation has begun from the UTC day of its `at`, so the whole day counts. Without `at` it has begun from its declaration.
- **S3** The notice names the action as the caller's API version knows it, so a renamed action is announced under its older name.

<!-- src: packages/core/src/api-versions/resolve-version.ts:77-84, packages/core/src/api-versions/deprecated-from.ts:3-14, packages/core/src/api-versions/deprecations-of.ts:6-11, packages/core/src/api-versions/deprecations-of.ts:34-41, packages/core/src/api-versions/deprecation-notice.ts:1-15 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/api-versions/deprecations-of.ts:12-43 -->

## Where to go next

- [Write the deprecation and sunset headers](write-the-deprecation-and-sunset-headers.md): the header values for the same dates.
- [Choose the API version](choose-the-api-version.md): how a session gets its deprecation.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
