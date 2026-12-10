# Drive a command to a failure

<!-- page: template=flow-page/1 head=a1eff492 -->

A test runs a command's decide function with its requests answered as data and checks that it fails with a given error code.

<!-- src: packages/testing/src/drive/drive.ts:167-175 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Drive a command with answers](drive-a-command-with-answers.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls drive and then throws"])
  S1[["Drive a command with answers"]]
  S2{"Did the drive end in an error?"}
  S3{"Is it a keelwerk error?"}
  S4{"Does its code match?"}
  E1(["E1: ok"])
  E2(["E2: passed through"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E3
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| E1
  click S1 href "drive-a-command-with-answers.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2,E3,E4 err
  class S1 link
```

Links in the diagram: [Drive a command with answers](drive-a-command-with-answers.md).

## Endings

| End | Result              | When                                                                                              | The caller receives                                         | Proved by                                 |
| --- | ------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ----------------------------------------- |
| E1  | `ok`                | The handler fails with a keelwerk error whose code is the one given.                              | `throws` resolves with no value.                            | `packages/testing/src/drive/drive.ts:174` |
| E2  | `passed through`    | The drive ends in an error that is no keelwerk error, a failed expectation of the drive included. | The error, rethrown unchanged.                              | `packages/testing/src/drive/drive.ts:172` |
| E3  | `refused at set-up` | The handler finishes without an error.                                                            | The test fails: "the handler was expected to fail".         | `packages/testing/src/drive/drive.ts:173` |
| E4  | `refused at set-up` | The error is a keelwerk error with another code.                                                  | The test fails: the code found differs from the code given. | `packages/testing/src/drive/drive.ts:174` |

<!-- src: packages/testing/src/drive/drive.ts:172-174, packages/testing/test/drive.test.ts:46, packages/testing/test/drive.test.ts:52 -->

## Steps

- **S1** The drive runs as in the page before, with the same steps; requests that nothing expected, a request that differs and an expected request never made surface here as errors that are no keelwerk errors.
- **S2** The error of the run is caught; no error is a failure of this check.
- **S3** An error that is no keelwerk error is thrown again.
- **S4** The code of the error must equal the code given.

<!-- src: packages/testing/src/drive/drive.ts:110-143, packages/testing/src/drive/drive.ts:167-175 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/testing/src/drive/drive.ts:167-175 -->

## Where to go next

- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
