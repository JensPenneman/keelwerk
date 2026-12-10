# Create a local client

<!-- page: template=flow-page/1 head=a1eff492 -->

A test gets a client that calls the actions of a started runtime as one of its tenants and as one principal.

<!-- src: packages/testing/src/harness/create-local-client.ts:152-170 -->

Reached from: [Testing flows](README.md), [@keelwerk/testing](../../README.md), [Start a test runtime](start-a-test-runtime.md).

## Diagram

```mermaid
flowchart TD
  START(["A test calls createLocalClient"])
  S1{"Is the tenant found?"}
  S2["Bind the runtime, tenant and principal"]
  E1(["E1: core.not_found 404"])
  E2(["E2: ok"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result           | When                                             | The caller receives                                                                               | Proved by                                                                                                              |
| --- | ---------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| E1  | `core.not_found` | The name given matches no tenant of the runtime. | 404: "The test runtime has no tenant " followed by the name and a full stop.                      | none                                                                                                                   |
| E2  | `ok`             | The tenant is found.                             | The `AppClient` bound to the runtime, the tenant, the principal and a source of client addresses. | [slice-1.test.ts](../../test/slice-1.test.ts): "addBook as a user returns the book id, and findByIsbn returns the row" |

<!-- src: packages/testing/src/harness/create-local-client.ts:156-169, packages/testing/src/harness/create-local-client.ts:161-163, packages/testing/test/slice-1.test.ts:53 -->

## Steps

- **S1** The tenant is the one named in the options, or the first tenant of the runtime when none is named. A name that matches no tenant refuses the client.
- **S2** The client is bound to the runtime, that tenant, the principal given in the options and a fresh source of client addresses.

<!-- src: packages/testing/src/harness/create-local-client.ts:156-169 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/testing/src/harness/create-local-client.ts:152-170 -->

## Where to go next

- [Call an action in a test](call-an-action-in-a-test.md): the calls that the bound client makes.
- [Testing flows](README.md): every flow of this package.
- [@keelwerk/testing](../../README.md): what the package adds and how to use it.
