# Expect a call to be allowed

<!-- page: template=flow-page/1 head=a1eff492 -->

A test passes the promise of a call to expectAllowed and checks that the call got past the policy and the other common steps.

<!-- src: packages/testing/src/policy/expect-allowed.ts:4-21 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls expectAllowed with a call"])
  S1{"Does the call resolve?"}
  S2{"Is the failure a keelwerk error?"}
  S3{"Does its code start with core?"}
  E1(["E1: ok"])
  E2(["E2: ok"])
  E3(["E3: passed through"])
  E4(["E4: refused at set-up"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E3
  S2 -->|"yes"| S3
  S3 -->|"yes"| E4
  S3 -->|"no"| E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
  class E3,E4 err
```

## Endings

| End | Result              | When                                                                                                       | The caller receives                                                                                       | Proved by                                             |
| --- | ------------------- | ---------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------- |
| E1  | `ok`                | The call resolves.                                                                                         | `expectAllowed` resolves with no value.                                                                   | `packages/testing/src/policy/expect-allowed.ts:15`    |
| E2  | `ok`                | The call fails with an error whose code does not start with `core.`, so an error that the action declares. | `expectAllowed` resolves with no value.                                                                   | `packages/testing/src/policy/expect-allowed.ts:17-20` |
| E3  | `passed through`    | The call rejects with something that is no keelwerk error.                                                 | The rejection, rethrown unchanged.                                                                        | `packages/testing/src/policy/expect-allowed.ts:16`    |
| E4  | `refused at set-up` | The call fails with a keelwerk error whose code starts with `core.`.                                       | The test fails: "the call did not reach the action" with the code, the reason and the rules of the error. | `packages/testing/src/policy/expect-allowed.ts:17-20` |

<!-- src: packages/testing/src/policy/expect-allowed.ts:15-20, packages/testing/src/policy/expect-allowed.test.ts:6, packages/testing/src/policy/expect-allowed.test.ts:10, packages/testing/src/policy/expect-allowed.test.ts:20, packages/testing/src/policy/expect-allowed.test.ts:29, packages/testing/src/policy/expect-allowed.test.ts:33 -->

## Steps

- **S1** The call is awaited; success passes.
- **S2** Only a keelwerk error can show that the call was refused; any other rejection is a bug of the test or the app and is thrown again.
- **S3** Every `core.` code (unauthenticated, forbidden, validation, not found and the rest) means the call did not reach the action.

<!-- src: packages/testing/src/policy/expect-allowed.ts:11-20 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/testing/src/policy/expect-allowed.ts:10-21 -->

## Where to go next

- [Expect a call to be denied](expect-a-call-denied.md): the opposite check.
- [Call an action in a test](call-an-action-in-a-test.md): the call whose promise this check takes.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
