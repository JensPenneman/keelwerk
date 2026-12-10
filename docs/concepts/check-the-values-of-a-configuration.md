# Check the values of a configuration

<!-- page: template=flow-page/1 head=a1eff492 -->

For each module of the app, `createBackend` checks the configuration values against the module's shape, checks the core's quota values and finds the secrets to seal.

<!-- src: packages/core/src/control/create-backend.ts:32-145 -->

Reached from: [Check the configuration of a backend](check-the-configuration-of-a-backend.md), [Create a backend](create-a-backend.md), [@keelwerk/core](../../packages/core/README.md).

## Diagram

```mermaid
flowchart TD
  START(["A module's values are checked"])
  S1{"The shape answers at once?"}
  S2{"Values pass the shape?"}
  S3{"Core quota values are given?"}
  S4{"A quota checker is given?"}
  S5{"The checker accepts every quota?"}
  S6{"The refusal is a validation error?"}
  S7{"A secret sits where it is not sealed?"}
  S8{"Every secret value is text?"}
  E1(["E1: core.internal 500"])
  E2(["E2: core.validation 422"])
  E3(["E3: core.internal 500"])
  E4(["E4: core.validation 422"])
  E5(["E5: passed through"])
  E6(["E6: core.validation 422"])
  E7(["E7: core.validation 422"])
  E8(["E8: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| S7
  S3 -->|"yes"| S4
  S4 -->|"no"| E3
  S4 -->|"yes"| S5
  S5 -->|"yes"| S7
  S5 -->|"no"| S6
  S6 -->|"yes"| E4
  S6 -->|"no"| E5
  S7 -->|"yes"| E6
  S7 -->|"no"| S8
  S8 -->|"no"| E7
  S8 -->|"yes"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5,E8 neutral
  class E1,E2,E3,E4,E6,E7 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.internal` | The module's shape validates asynchronously. | 500: `The config shape of "<id>" is asynchronous.` | none |
| E2 | `core.validation` | A value breaks the module's shape, or a required field is missing. | 422: `The configuration of "<id>" is not valid.` with one issue per member, the path starting at the module id. | [create-backend.test.ts](../../packages/core/src/control/create-backend.test.ts): "a shape refusal of the member comes first: default is refused at its path" |
| E3 | `core.internal` | `config.core.quotas` is given, even with no members, and no quota checker is given. | 500: "A backend configures quota values but no check of them was given." | [create-backend.test.ts](../../packages/core/src/control/create-backend.test.ts): "members and no checker fail closed as internal" |
| E4 | `core.validation` | The checker refuses a quota with a validation error. | 422: `The configuration of "core" is not valid.` with an issue at `core`, `quotas` and the dimension. | [create-backend.test.ts](../../packages/core/src/control/create-backend.test.ts): "a refusal of the checker is a validation error at the member path, before the store is read" |
| E5 | `passed through` | The checker throws an error that is not a validation error. | The error of the checker, unchanged. | [create-backend.test.ts](../../packages/core/src/control/create-backend.test.ts): "an error that is not a validation error passes through" |
| E6 | `core.validation` | A secret field sits in a list, a set or another place the kernel does not seal. | 422: `<module>.<field> holds a secret at a position where the kernel does not seal it.` | none |
| E7 | `core.validation` | A secret field holds a value that is not text. | 422: `<module>.<field> takes the secret's value.` | none |
| E8 | `continues` | Every module passes. | No answer is sent here; the name is checked next. | [quota-backend-config.test.ts](../../packages/testing/test/kernel/quota-backend-config.test.ts): "a backend created with a quota value stores it and the cache reads it at backend scope and for a tenant without a row" |

<!-- src: packages/core/src/control/create-backend.ts:99-101, packages/core/src/control/create-backend.ts:102-112, packages/core/src/control/create-backend.ts:37-43, packages/core/src/control/create-backend.ts:45-54, packages/core/src/control/create-backend.ts:118-131, packages/core/src/control/create-backend.ts:135-139, packages/core/src/control/create-backend.test.ts:23, packages/core/src/control/create-backend.test.ts:29, packages/core/src/control/create-backend.test.ts:48, packages/core/src/control/create-backend.test.ts:58, packages/testing/test/kernel/quota-backend-config.test.ts:29 -->

## Steps

- **S1** The core is checked first, then the other modules. A module given no values is checked as `{}`, so a missing required field refuses the backend.
- **S2** The shape fills defaults; the validated values are what the backend stores.
- **S3** Only the module `core` has quota values (`quotas`).
- **S4** The checker (`checkQuotaValue`) is a function that takes a dimension and a limit and answers the text to store.
- **S5** Each accepted quota is stored in the canonical text the checker answers.
- **S6** Only a validation error becomes an issue at the member's path; any other error leaves as it is.
- **S7** The kernel seals a `field.secret()` member that is a direct member of the shape.
- **S8** A secret member that is given is collected with its module id and field, to be sealed when everything else holds.

<!-- src: packages/core/src/control/create-backend.ts:88-97, packages/core/src/control/create-backend.ts:113-117, packages/core/src/control/create-backend.ts:166-176, packages/core/src/control/create-backend.ts:45-54, packages/core/src/control/create-backend.ts:118-141 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/control/create-backend.ts:68-145 -->

## Where to go next

- [Create a backend](create-a-backend.md): the whole create, from the check to the write.
- [Check the configuration of a backend](check-the-configuration-of-a-backend.md): the modules a configuration names.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
