# Call an action in a test

<!-- page: template=flow-page/1 head=a1eff492 -->

A test calls an action through a local client and gets the action's value, or the error that refused or failed the call.

<!-- src: packages/testing/src/harness/create-local-client.ts:33-81 -->

Reached from: [Create a local client](create-a-local-client.md), [Testing flows](README.md), [@keelwerk/testing](../../README.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that the local client adds.

## Diagram

```mermaid
flowchart TD
  START(["A test calls client.invoke or client.attempt"])
  S1{"Does the call ask to wait for effects?"}
  S2[["Common steps of an action call"]]
  S3{"Outcome ok?"}
  E1(["E1: core.live_unavailable 503"])
  E2(["E2: passed through"])
  E3(["E3: ok"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 --> S3
  S3 -->|"no"| E2
  S3 -->|"yes"| E3
  click S2 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
  class S2 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End    | Result                  | When                                                 | The caller receives                                                                                                  | Proved by                                                                                                              |
| ------ | ----------------------- | ---------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| E1     | `core.live_unavailable` | The call sets `waitEffects` to anything but `false`. | The error of kind `unavailable` (503): "Waiting for effects needs the live module, which this runtime does not run." | `packages/testing/src/harness/create-local-client.ts:40-41`                                                            |
| E2     | `passed through`        | The outcome of the invoker is a failure.             | The failed outcome's error: `invoke` throws it, and `attempt` returns it as `{ ok: false, error }`.                  | [slice-1.test.ts](../../test/slice-1.test.ts): "anonymous is unauthenticated"                                          |
| E3     | `ok`                    | The outcome is ok.                                   | The value, or the receipt of a command; `attempt` also returns the `commandId` of a command.                         | [slice-1.test.ts](../../test/slice-1.test.ts): "addBook as a user returns the book id, and findByIsbn returns the row" |
| shared | `shared`                | Shared endings of every action call                  | The endings that the common steps give before and around the action's code.                                          | none                                                                                                                   |

<!-- src: packages/testing/src/harness/create-local-client.ts:40-42, packages/testing/src/harness/create-local-client.ts:54, packages/testing/src/harness/create-local-client.ts:57, packages/testing/src/harness/create-local-client.ts:70, packages/testing/src/harness/create-local-client.ts:75-79, packages/testing/src/harness/live-unavailable.ts:4-10, packages/testing/test/slice-1.test.ts:53, packages/testing/test/slice-1.test.ts:60 -->

## Steps

- **S1** A `waitEffects` option other than `false` refuses the call before anything runs.
- **S2** The invoker runs the call through the common steps, with a fresh request id, a test carrier for the client's tenant and principal, and a fresh client address.
- **S3** A failed outcome is handed on as the error. An ok outcome gives its receipt, or its value when there is no receipt.

A command gets the `commandId` option when one is given, and otherwise a random id.

<!-- src: packages/testing/src/harness/create-local-client.ts:40-60, packages/testing/src/harness/create-local-client.ts:62-81, packages/testing/src/harness/create-local-client.ts:44 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/testing/src/harness/create-local-client.ts:33-81 -->

## Where to go next

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md): the common steps that every call passes.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
