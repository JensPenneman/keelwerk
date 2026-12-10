# Retire an API version

<!-- page: template=flow-page/1 head=a1eff492 -->

The control command `core.retireApiVersion` checks that a version is no longer served, then moves every backend and tenant pin to a version that is.

<!-- src: packages/core/src/runtime/answer-retire-api-version.ts:15-34, packages/core/src/api-versions/retire-version.ts:21-47, packages/core/src/api-versions/repin-retired-pins.ts:122-164 -->

Reached from: [Choose the API version](choose-the-api-version.md), [Define the API versions of an app](define-the-api-versions-of-an-app.md), [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator calls core.retireApiVersion"])
  S1{"Process serves the app?"}
  S2{"App declares API versions?"}
  S3{"Version is a date?"}
  S4{"Version declared, or below the oldest?"}
  S5{"Version no longer served today?"}
  S6["Move every retired pin to its target"]
  E1(["E1: core.unavailable 503"])
  E2(["E2: core.api_version_unknown 400"])
  E3(["E3: core.api_version_invalid 400"])
  E4(["E4: core.api_version_unknown 400"])
  E5(["E5: core.conflict 409"])
  E6(["E6: ok"])
  E7(["E7: passed through"])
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
  S6 -->|"all moved"| E6
  S6 -->|"a move fails"| E7
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E6 ok
  class E1,E2,E3,E4,E5,E7 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.unavailable` | This process does not serve the app named in the input. | 503: "The process does not serve app \"<app>\"." | `packages/core/src/runtime/answer-retire-api-version.ts:26-27` |
| E2 | `core.api_version_unknown` | The app declares no API versions. | 400: "'<version>' is not an API version of this app." with the version in the details. | [retire-version.test.ts](../../packages/core/src/api-versions/retire-version.test.ts): "an undeclared later date is core.api_version_unknown" |
| E3 | `core.api_version_invalid` | The version text is not of the form `YYYY-MM-DD`. | 400: "The API version '<version>' is not a date of the form YYYY-MM-DD." | `packages/core/src/api-versions/resolve-version.ts:50-58` |
| E4 | `core.api_version_unknown` | The date is not declared and is not below the oldest declared date. | 400: "'<version>' is not an API version of this app." with the version in the details. | [retire-version.test.ts](../../packages/core/src/api-versions/retire-version.test.ts): "an undeclared later date is core.api_version_unknown" |
| E5 | `core.conflict` | The version is still served: it is not deprecated, or today is not past its sunset date. | 409: "The API version '<version>' is not deprecated." or "... is served until <sunset>." The details hold the version and its sunset. Nothing is moved. | [retire-version.test.ts](../../packages/core/src/api-versions/retire-version.test.ts): "refuses a version before its sunset with core.conflict"; "refuses a version that is not deprecated" |
| E6 | `ok` | The version is retired and every pin that points at a retired version has moved. | The app, the version, the `floor` (the oldest served version newer than it, else the head) and the counts of re-pinned `tenants` and `backends`. A second call moves nothing. | [deprecation.test.ts](../../packages/testing/test/kernel/deprecation.test.ts): "after the sunset retire re-pins the tenant below the floor by a core.tenant.repinApiVersion event, and its pin names the floor afterwards"; "a second retire re-pins nothing" |
| E7 | `passed through` | Moving a pin fails, or the call's signal is aborted. | The error of the failed part, unchanged. Pins moved so far stay moved; a rerun finishes the rest. | [repin-retired-pins.test.ts](../../packages/core/src/api-versions/repin-retired-pins.test.ts): "an abort stops the walk between rows and a rerun finishes the rest" |

<!-- src: packages/core/src/runtime/answer-retire-api-version.ts:26-27, packages/core/src/api-versions/retire-version.ts:26-33, packages/core/src/api-versions/resolve-version.ts:50-58, packages/core/src/api-versions/resolve-version.ts:59-70, packages/core/src/api-versions/accepts-version.ts:11-17, packages/core/src/api-versions/retire-version.ts:34-45, packages/core/src/runtime/answer-retire-api-version.ts:29-33, packages/core/src/api-versions/repin-retired-pins.ts:64, packages/core/src/api-versions/repin-retired-pins.ts:148, packages/core/src/http/status-of-error.ts:3-7, packages/core/src/http/status-of-error.ts:16, packages/core/src/http/status-of-error.ts:34-35, packages/core/src/api-versions/retire-version.test.ts:52, packages/core/src/api-versions/retire-version.test.ts:22, packages/core/src/api-versions/retire-version.test.ts:28, packages/testing/test/kernel/deprecation.test.ts:204, packages/testing/test/kernel/deprecation.test.ts:233, packages/core/src/api-versions/repin-retired-pins.test.ts:140 -->

## Steps

- **S1** The runtime answers the command. The deployment-scope command runner has already authorised the call.
- **S2** An app without declared versions has nothing to retire.
- **S3** A version is retired when it is below the oldest declared date, or when today is past the sunset date of its declaration. Today is the UTC date.
- **S4** A date that is neither declared nor below the oldest is not a version of the app.
- **S5** A version that is still served cannot be retired. Its sunset date is the last day it is served.
- **S6** Every backend of the app, and every tenant of those backends, whose pin is retired gets one control command `backend.repinApiVersion` or `tenant.repinApiVersion`. The target is the oldest served version newer than the pin, so an older version with an extended sunset keeps its pins. Rows are read in pages by id. A row that changed meanwhile is read once more and skipped when it needs no move.

<!-- src: packages/core/src/runtime/answer-retire-command.ts:13-47, packages/core/src/api-versions/resolve-version.ts:50-84, packages/core/src/api-versions/retire-version.ts:34-45, packages/core/src/api-versions/served-target-of.ts:3-12, packages/core/src/api-versions/repin-retired-pins.ts:99-119, packages/core/src/api-versions/repin-retired-pins.ts:46-69, packages/core/src/api-versions/repin-retired-pins.ts:122-164 -->

## Settings and limits

- `pageSize`: option of `repinRetiredPins`; rows read at a time, 500 by default.

<!-- src: packages/core/src/api-versions/repin-retired-pins.ts:12, packages/core/src/api-versions/repin-retired-pins.ts:129-132 -->

## Where to go next

- [Choose the API version](choose-the-api-version.md): how a call meets a retired version.
- [Define the API versions of an app](define-the-api-versions-of-an-app.md): the dates and sunsets this flow reads.
- [Write the deprecation and sunset headers](write-the-deprecation-and-sunset-headers.md): how a deprecation reaches the caller.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
