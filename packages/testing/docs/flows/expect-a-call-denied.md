# Expect a call to be denied

<!-- page: template=flow-page/1 head=a1eff492 -->

A test passes the promise of a call to expectDenied and checks that the policy refused it, with a given rule when one is named.

<!-- src: packages/testing/src/policy/expect-denied.ts:4-24 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls expectDenied with a call"])
  S1{"Does the call fail?"}
  S2{"Is the failure a keelwerk error?"}
  S3{"Is its kind forbidden or unauthenticated?"}
  S4{"Is the rule named and missing?"}
  E1(["E1: ok"])
  E2(["E2: refused at set-up"])
  E3(["E3: refused at set-up"])
  E4(["E4: refused at set-up"])
  E5(["E5: refused at set-up"])
  START --> S1
  S1 -->|"no"| E2
  S1 -->|"yes"| S2
  S2 -->|"no"| E3
  S2 -->|"yes"| S3
  S3 -->|"no"| E4
  S3 -->|"yes"| S4
  S4 -->|"yes"| E5
  S4 -->|"no"| E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class E2,E3,E4,E5 err
```

## Endings

| End | Result              | When                                                                                                          | The caller receives                                                                   | Proved by                                            |
| --- | ------------------- | ------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| E1  | `ok`                | The call fails with a `forbidden` or `unauthenticated` error, and the rule named, if any, is among its rules. | `expectDenied` resolves with no value.                                                | `packages/testing/src/policy/expect-denied.ts:38-44` |
| E2  | `refused at set-up` | The call resolves.                                                                                            | The test fails: "the call was allowed".                                               | `packages/testing/src/policy/expect-denied.ts:35`    |
| E3  | `refused at set-up` | The call rejects with something that is no keelwerk error.                                                    | The test fails: "the call failed with" and the rejection as text.                     | `packages/testing/src/policy/expect-denied.ts:36`    |
| E4  | `refused at set-up` | The error has another kind, such as `validation`.                                                             | The test fails: the kind is not one of `forbidden` and `unauthenticated`.             | `packages/testing/src/policy/expect-denied.ts:38`    |
| E5  | `refused at set-up` | A rule id is given and the error names no rule with that id.                                                  | The test fails: "the rules" with the rules of the error, "do not include" and the id. | `packages/testing/src/policy/expect-denied.ts:40-43` |

<!-- src: packages/testing/src/policy/expect-denied.ts:10-23, packages/testing/src/policy/expect-denied.test.ts:13, packages/testing/src/policy/expect-denied.test.ts:18, packages/testing/src/policy/expect-denied.test.ts:22, packages/testing/src/policy/expect-denied.test.ts:26 -->

## Steps

- **S1** The call is awaited; a call that resolves was allowed.
- **S2** A rejection must be a keelwerk error.
- **S3** The kind of the error is `forbidden` or `unauthenticated`.
- **S4** The rules of the error are compared by id: the deciding deny rule, or a rule that had to allow, may match. An error with no rules has an empty list.

<!-- src: packages/testing/src/policy/expect-denied.ts:14-22 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/testing/src/policy/expect-denied.ts:9-24 -->

## Where to go next

- [Expect a call to be allowed](expect-a-call-allowed.md): the opposite check.
- [Call an action in a test](call-an-action-in-a-test.md): the call whose promise this check takes.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
