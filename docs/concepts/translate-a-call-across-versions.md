# Translate a call across versions

<!-- page: template=flow-page/1 head=a1eff492 -->

The invoker translates a call made at an older API version: its input to the head version, its answer back to the caller's version.

<!-- src: packages/core/src/invoker/stages/translate.ts:10-40, packages/core/src/api-versions/translate-input.ts:8-38, packages/core/src/api-versions/translate-output.ts:8-30 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Life of an action call](life-of-an-action-call.md), [Check input and rights of a call](check-input-and-rights-of-a-call.md), [Shape and send the answer](shape-and-send-the-answer.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that the version changes add.

## Diagram

```mermaid
flowchart TD
  START(["A call at an older version"])
  S1{"Translation exists and action touched?"}
  S2{"Translating the input?"}
  S3["Apply lacking changes, oldest first"]
  S4{"A transform threw or gave a non-object?"}
  S5{"Translated input fits the head schema?"}
  S6["Apply lacking changes, newest first"]
  S7{"A transform threw or gave a non-object?"}
  S8["Narrow the answer to the selection"]
  E1(["E1: continues"])
  E2(["E2: core.version_change_failed 500"])
  E3(["E3: core.version_change_failed 500"])
  E4(["E4: continues"])
  E5(["E5: core.version_change_failed 500"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| S3
  S2 -->|"no"| S6
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| E4
  S6 --> S7
  S7 -->|"yes"| E5
  S7 -->|"no"| S8
  S8 --> E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E4,E6 neutral
  class E2,E3,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | No translation exists, or no lacking change touches the action. | Nothing yet; the value goes on unchanged. | [translate.test.ts](../../packages/core/src/api-versions/translate.test.ts): "an untouched action and an absent translation pass the value as it is" |
| E2 | `core.version_change_failed` | An input transform throws or returns something that is not an object. | 500 with `details` holding `change`, `action` and `direction`: "The input transform of "<change>" for "<action>" failed." | [translate.test.ts](../../packages/core/src/api-versions/translate.test.ts): "a throwing transform is core.version_change_failed with change, action and direction" |
| E3 | `core.version_change_failed` | The translated input does not fit the head schema. | 500 with the schema issues and `details` holding `action` and `direction`: "The input of "<action>" no longer fits its schema after the version changes." | [translate.test.ts](../../packages/core/src/api-versions/translate.test.ts): "translate checks the translated input against the head schema" |
| E4 | `continues` | Every lacking change applies and the head schema accepts the result. | Nothing yet; the call goes on with the head-version input. | [translate.test.ts](../../packages/core/src/api-versions/translate.test.ts): "a renamed field is renamed in rows, patches, set items, selections, sorts and nested filters"; "custom transforms see the newer names in both directions" |
| E5 | `core.version_change_failed` | An output transform throws or returns something that is not an object. | 500 with `details` holding `change`, `action` and `direction`: "The output transform of "<change>" for "<action>" failed." | [translate.test.ts](../../packages/core/src/api-versions/translate.test.ts): "a throwing transform is core.version_change_failed with change, action and direction" |
| E6 | `continues` | Every lacking change applies to the answer. | Nothing yet; the answer goes on in the older version's names, cut to what the caller selected. | [translate.test.ts](../../packages/core/src/api-versions/translate.test.ts): "the output answers the older names, and `$masked` follows"; [masked-output.test.ts](../../packages/core/src/api-versions/masked-output.test.ts): "the answer is narrowed to the selected older names again, masked names stay named" |

<!-- src: packages/core/src/invoker/stages/translate.ts:24-39, packages/core/src/api-versions/apply-transform.ts:10-38, packages/core/src/api-versions/version-change-failure.ts:5-25, packages/core/src/api-versions/translate.test.ts:218, packages/core/src/api-versions/translate.test.ts:150, packages/core/src/api-versions/translate.test.ts:245, packages/core/src/api-versions/translate.test.ts:111, packages/core/src/api-versions/translate.test.ts:76, packages/core/src/api-versions/translate.test.ts:63, packages/core/src/errors/core-error-codes.ts:70 -->

## Steps

- **S1** The translation of the session's version is built once per registry and version: it lists the changes the version lacks, oldest first, and the actions they touch. A version that adopts every change lacks none.
- **S2** The same stage runs twice per call: for the input before the rules decide, for the answer after it is shaped. A subscription runs the answer direction once per item.
- **S3** Per lacking change: its mechanical part first, then its custom transform, which sees the change's newer names. Mechanical means renamed, dropped and defaulted fields, in rows, selections, sorts and filters.
- **S4** `applyTransform` runs each transform; an error or a result that is not an object ends the call.
- **S5** The translated input is checked against the action's head schema; the issues go into the error.
- **S6** Per lacking change: its custom transform first, which sees the newer names and no masked value, then its mechanical part. The `$masked` names of a row follow the renames.
- **S7** The same `applyTransform` guards the output transforms.
- **S8** The caller's own input, in the version's names, limits the answer to the selection it made, since the head may have been asked for more.

After a failure, the invoker passes the error through `translateError`, which gives it the code and issue paths of the caller's version. Kind, message, retry hints and `details` of a declared error stay as they are.

<!-- src: packages/core/src/invoker/stages/translate.ts:10-40, packages/core/src/api-versions/apply-version-changes.ts:9-28, packages/core/src/api-versions/translate-input.ts:8-38, packages/core/src/api-versions/translate-output.ts:8-30, packages/core/src/api-versions/apply-transform.ts:6-38, packages/core/src/api-versions/apply-output-transform.ts:7-21, packages/core/src/invoker/create-invoker.ts:125, packages/core/src/invoker/create-invoker.ts:179, packages/core/src/invoker/create-invoker.ts:253-257, packages/core/src/api-versions/translate-error.ts:6-41, packages/core/src/invoker/subscription-item-of.ts:24 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/stages/translate.ts:17-40 -->

## Where to go next

- [Check input and rights of a call](check-input-and-rights-of-a-call.md): the stage that runs the input translation.
- [Shape and send the answer](shape-and-send-the-answer.md): the stage that runs the output translation.
- [Choose the API version](choose-the-api-version.md): how a call gets its version.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
