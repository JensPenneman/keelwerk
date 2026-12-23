# Drive a command with answers

<!-- page: template=flow-page/1 head=a1eff492 -->

A test runs a command's decide function with its requests answered as data, with no storage and no runtime, and checks the events and the result.

<!-- src: packages/testing/src/drive/drive.ts:86-153, packages/testing/src/drive/drive.ts:163-176 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Drive a command to a failure](drive-a-command-to-a-failure.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls drive and then returns"])
  S1{"Is the command in the app?"}
  S2["Record the expected requests"]
  S3{"Is a request still expected?"}
  S4{"Is it the next request expected?"}
  S5{"Does the handler finish?"}
  S9{"Is it a keelwerk error with a request still expected?"}
  S6{"Were all expected requests made?"}
  S7{"Are the events as expected?"}
  S8{"Is the result as expected?"}
  E1(["E1: refused at set-up"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: passed through"])
  E5(["E5: refused at set-up"])
  E6(["E6: refused at set-up"])
  E7(["E7: refused at set-up"])
  E8(["E8: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"no"| S9
  S9 -->|"no"| E4
  S9 -->|"yes"| E5
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E6
  S7 -->|"yes"| S8
  S8 -->|"no"| E7
  S8 -->|"yes"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E8 ok
  class E1,E2,E3,E4,E5,E6,E7 err
```

## Endings

| End | Result              | When                                                                                                       | The caller receives                                                                                                                        | Proved by                                     |
| --- | ------------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| E1  | `refused at set-up` | The reference names no command of the app.                                                                 | The test fails: "\"<reference>\" is not a command of the app".                                                                             | `packages/testing/src/drive/drive.ts:106-108` |
| E2  | `refused at set-up` | The handler makes a request that no `expect` gave an answer to.                                            | The test fails: "the handler made a request nothing expected: " and the request as JSON.                                                   | `packages/testing/src/drive/drive.ts:128-130` |
| E3  | `refused at set-up` | The request differs from the next expected one, or an expected id prefix belongs to no entity.             | The test fails with a diff: "the handler yielded another request than the next one expected"; or "no entity of the app has the id prefix". | `packages/testing/src/drive/drive.ts:132-136` |
| E4  | `passed through`    | The decision of the handler throws an error that is no keelwerk error, or every expected request was made. | The error, unchanged; `returns` rejects with it.                                                                                           | `packages/testing/src/drive/drive.ts:144-152` |
| E5  | `refused at set-up` | An expected request was never made, also when the handler failed with a keelwerk error.                    | The test fails: the code and message of that error first when the drive ended with one, then "requests were expected and never made".      | `packages/testing/src/drive/drive.ts:145-150` |
| E6  | `refused at set-up` | The drafts differ from the expected events, or an expected event names an unknown id prefix.               | The test fails with a diff: "the handler returned other events than expected".                                                             | `packages/testing/src/drive/drive.ts:166-170` |
| E7  | `refused at set-up` | The result differs from the expected result.                                                               | The test fails with a diff: "the handler returned another result than expected".                                                           | `packages/testing/src/drive/drive.ts:171-175` |
| E8  | `ok`                | The requests, the events and the result are as expected.                                                   | `returns` resolves with no value.                                                                                                          | `packages/testing/src/drive/drive.ts:163-175` |

<!-- src: packages/testing/src/drive/drive.ts:106-108, packages/testing/src/drive/drive.ts:125-137, packages/testing/src/drive/drive.ts:144-152, packages/testing/src/drive/drive.ts:166-175, packages/testing/test/drive.test.ts:65, packages/testing/test/drive.test.ts:59, packages/testing/test/drive.test.ts:118, packages/testing/test/drive.test.ts:70, packages/testing/test/drive.test.ts:83, packages/testing/test/drive-refusals.test.ts:26, packages/testing/test/drive-refusals.test.ts:32, packages/testing/test/drive-refusals.test.ts:38, packages/testing/test/drive-refusals.test.ts:44, packages/testing/test/drive-refusals.test.ts:59, packages/testing/test/drive.test.ts:106, packages/testing/test/drive.test.ts:164 -->

## Steps

- **S1** The command is a part that `defineCommand` returned, or its reference. The reference is looked up in the registry of the app.
- **S2** Each `expect` with `answer` adds one step. A matcher for a load names the module by its context name; one for an id or a draft names an entity by its id prefix.
- **S3** `returns` runs the handler with its real context, in a fixed tenant scope, with the clock at the given `now` or at its default, and with `principal` or the person `tester` with no roles.
- **S4** Each request the handler yields is compared with the next step, and gets the answer that step holds.
- **S5** The handler may throw: its error ends the drive. An error that is no keelwerk error, such as a failed expectation of the drive itself, is rethrown at once; a keelwerk error is rethrown after the queue check of S6, which names that error first when a request is still expected. Use the page that follows for a command that is meant to fail.
- **S6** After the handler finished, the queue of expected steps must be empty.
- **S7** The drafts the handler returned are compared with `events`; an expected event without an `id` accepts any text.
- **S8** The result is compared with `result`.

<!-- src: packages/testing/src/drive/drive.ts:22-26, packages/testing/src/drive/drive.ts:104-139, packages/testing/src/drive/drive.ts:110-153, packages/testing/src/drive/drive.ts:163-175, packages/testing/src/drive/drive-options.ts:1-15 -->

## Settings and limits

- `now`: option of `drive`, any instant, default `2026-01-01T00:00:00Z`; the clock the handler reads.
- `principal`: option of `drive`, default the person `tester` with no roles and no claims; who the handler acts as.

<!-- src: packages/testing/src/drive/drive.ts:117-121, packages/testing/src/drive/drive-options.ts:1-15 -->

## Where to go next

- [Drive a command to a failure](drive-a-command-to-a-failure.md): when the command is meant to end with an error.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
