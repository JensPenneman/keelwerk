# Define the API versions of an app

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer lists an app's dated API versions, oldest first; the call refuses a list that is empty, out of order or badly dated, and names the head.

<!-- src: packages/core/src/dsl/define-api-versions.ts:42-74 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Define an app from definers](define-an-app-from-definers.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer calls defineApiVersions"])
  S1{"At least one version?"}
  S2{"Each date a calendar date?"}
  S3{"Dates in increasing order?"}
  S4{"Deprecation dates calendar dates?"}
  S5{"Sunset after deprecation?"}
  S6["Return versions, dates and head"]
  E1(["E1: core.internal"])
  E2(["E2: core.internal"])
  E3(["E3: core.internal"])
  E4(["E4: core.internal"])
  E5(["E5: core.internal"])
  E6(["E6: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6 ok
  class E1,E2,E3,E4,E5 err
```

## Endings

Every refusal is a thrown `KeelwerkError` with the code `core.internal`. Its `details` hold the named problem `invalidApiVersions` and a reference.

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The list holds no version. | A throw: "defineApiVersions needs at least one version." with reference `apiVersions`. | [define-api-versions.test.ts](../../packages/core/src/dsl/define-api-versions.test.ts): "refuses a list that is empty" |
| E2 | `core.internal` | A date is not a `YYYY-MM-DD` date that exists on the calendar. | A throw naming the date as reference. | [define-api-versions.test.ts](../../packages/core/src/dsl/define-api-versions.test.ts): "refuses a date that is not on the calendar" |
| E3 | `core.internal` | A date is not after the one before it. | A throw: the version "does not come after" the previous one. | [define-api-versions.test.ts](../../packages/core/src/dsl/define-api-versions.test.ts): "refuses versions that are not strictly increasing" |
| E4 | `core.internal` | A `deprecated` entry has an `at` or `sunset` that is not a calendar date. | A throw: "The deprecation of '<date>' needs calendar dates." | none |
| E5 | `core.internal` | A `deprecated` entry has a `sunset` that is not after its `at`. | A throw: "The sunset of '<date>' must come after its deprecation date." | [define-api-versions.test.ts](../../packages/core/src/dsl/define-api-versions.test.ts): "refuses a sunset that does not follow the deprecation" |
| E6 | `ok` | Every check passes. | An object with `versions`, `dates` oldest first, and `head`, the last date. | [define-api-versions.test.ts](../../packages/core/src/dsl/define-api-versions.test.ts): "keeps the versions oldest first and names the head" |

<!-- src: packages/core/src/dsl/define-api-versions.ts:46-48, packages/core/src/dsl/define-api-versions.ts:51-53, packages/core/src/dsl/define-api-versions.ts:54-56, packages/core/src/dsl/define-api-versions.ts:59-62, packages/core/src/dsl/define-api-versions.ts:63-65, packages/core/src/dsl/define-api-versions.ts:68-73, packages/core/src/dsl/define-api-versions.test.ts:17, packages/core/src/dsl/define-api-versions.test.ts:27, packages/core/src/dsl/define-api-versions.test.ts:31, packages/core/src/dsl/define-api-versions.test.ts:39, packages/core/src/dsl/define-api-versions.test.ts:46 -->

## Steps

- **S1** The keys of the given object are the dates; an empty object is refused.
- **S2** A date is valid only when `YYYY-MM-DD` names a day that exists, so `2026-02-30` is refused.
- **S3** Dates are compared as text, strictly increasing; a repeated date is refused too.
- **S4** A `deprecated` entry holds an `at` and a `sunset`; both must be calendar dates.
- **S5** The `sunset` must be after the `at`.
- **S6** The result keeps the versions as given, lists the dates, and sets `head` to the last one.

<!-- src: packages/core/src/dsl/define-api-versions.ts:45-73, packages/core/src/api-versions/is-calendar-date.ts:4-14 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/dsl/define-api-versions.ts:42-74 -->

## Where to go next

- [Check version changes of an app](check-version-changes-of-an-app.md): the changes the versions adopt, checked when the app is composed.
- [Define an app from definers](define-an-app-from-definers.md): the other define calls.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
