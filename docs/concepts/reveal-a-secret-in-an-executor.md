# Reveal a secret in an executor

<!-- page: template=flow-page/1 head=1c56deda -->

An executor opens a secret of its effect's input, or of its module's configuration, by reference and with a reason; the reveal is logged and the value never is.

<!-- src: packages/core/src/executors/executor-secrets.ts:14-24, packages/core/src/executors/executor-secrets.ts:51-87 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Perform an effect executor](perform-an-effect-executor.md).

## Diagram

```mermaid
flowchart TD
  START(["An executor calls secrets.reveal"])
  S1{"The attempt is still running?"}
  S2{"Reference is stamped and held?"}
  S3{"Configuration secret fits this module and scope?"}
  S4{"Reason is not empty?"}
  S5["Log the reveal with its reason"]
  S6{"The key service finds the key?"}
  E1(["E1: passed through"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: core.request_not_allowed 500"])
  E4(["E4: core.request_not_allowed 500"])
  E5(["E5: core.not_found 404"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> S6
  S6 -->|"no"| E5
  S6 -->|"yes"| E6
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E6 neutral
  class E2,E3,E4,E5 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | The attempt has ended, or the job's signal has aborted. | `reveal` rejects with the signal's reason. Nothing is revealed. | [executor-secrets.test.ts](../../packages/core/src/executors/executor-secrets.test.ts): "nothing is revealed once the attempt has ended" |
| E2 | `core.request_not_allowed` | The reference is unstamped, plain, stamped for another module, or its text is not a secret member of the input or configuration. | 500: `secrets.reveal` "is not allowed here", naming the input and the configuration. | [executor-secrets.test.ts](../../packages/core/src/executors/executor-secrets.test.ts): "a reference that is unstamped, plain, or stamped for another module is refused"; [executor-secrets.test.ts](../../packages/core/src/executors/executor-secrets.test.ts): "a text that is not in the input is refused, though stamped for the module" |
| E3 | `core.request_not_allowed` | A configuration secret names another module, backend or tenant, or the scope is the deployment. | 500: "a configuration secret opens only for its own module, backend and tenant". | [executor-secrets.test.ts](../../packages/core/src/executors/executor-secrets.test.ts): "a configuration secret of another backend is refused even when it sits in the configuration"; [executor-secrets.test.ts](../../packages/core/src/executors/executor-secrets.test.ts): "a tenant's configuration secret is refused in another tenant of the same backend" |
| E4 | `core.request_not_allowed` | The reason is not a string or is empty after trimming. | 500: "it needs the reason for the reveal". | [executor-secrets.test.ts](../../packages/core/src/executors/executor-secrets.test.ts): "an empty reason is refused" |
| E5 | `core.not_found` | The key of the secret has been destroyed. | 404: the secret value or the configuration secret "is gone". | `packages/core/src/keys/create-key-service.ts:146`; `packages/core/src/keys/create-key-service.ts:179` |
| E6 | `continues` | The key service opens the value. | The secret as text. The log holds `executor reveal` with the effect and the reason. | [executor-secrets.test.ts](../../packages/core/src/executors/executor-secrets.test.ts): "a stamped member of the input opens and logs the reason with the effect" |

<!-- src: packages/core/src/executors/executor-secrets.ts:52-80, packages/core/src/executors/executor-secrets.ts:86, packages/core/src/keys/config-secrets.ts:118-126, packages/core/src/keys/create-key-service.ts:146, packages/core/src/keys/create-key-service.ts:179, packages/core/src/executors/executor-secrets.test.ts:75, packages/core/src/executors/executor-secrets.test.ts:93, packages/core/src/executors/executor-secrets.test.ts:103, packages/core/src/executors/executor-secrets.test.ts:149, packages/core/src/executors/executor-secrets.test.ts:128, packages/core/src/executors/executor-secrets.test.ts:162, packages/core/src/executors/executor-secrets.test.ts:201 -->

## Steps

- **S2** The reference must carry the stamp of the effect's module. Its text must be the text of a secret member of the input, found through the effect's input shape, or of a secret member of the module's configuration.
- **S3** A configuration secret text (`kwc1`) must name the module and the backend of the job, and a tenant's text the job's tenant. Secrets of the input skip this check.
- **S5** The log line holds the effect id and the reason, never the value. The key service logs `secret revealed` with the reason too.
- **S6** The value is opened in a read-only unit of the job's scope. A value sealed for the effect opens only for the effect and the member it was sealed under; a configuration secret has no effect binding. The context offers no `issue` and no `verify`, and records nothing.

<!-- src: packages/core/src/executors/executor-secrets.ts:40-49, packages/core/src/executors/executor-secrets.ts:64-76, packages/core/src/keys/config-secrets.ts:118-126, packages/core/src/executors/executor-secrets.ts:80-86, packages/core/src/executors/executor-secrets.test.ts:170, packages/core/src/executors/executor-secrets.test.ts:175 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/executors/executor-secrets.ts:25-89 -->

## Where to go next

- [Perform an effect executor](perform-an-effect-executor.md): the context that holds this `secrets`.
- [Fetch from an executor](fetch-from-an-executor.md): where an executor sends what it revealed.
- [Reveal a secret](reveal-a-secret.md): the key service that opens the value.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
