# Enter a tenant

<!-- page: template=flow-page/1 head=a1eff492 -->

An operator enters a tenant with a stated reason, so that commands after it may act in it with --tenant.

<!-- src: packages/cli/src/commands/tenant/enter.ts:1-55, packages/cli/src/commands/tenant/tenant-id-of.ts:1-40 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["An operator runs tenant enter"])
  S1{"Reason is given?"}
  S2{"Tenant name is known?"}
  S3{"One backend holds the name?"}
  S4{"Deployment accepts the call?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: usage error exit 2"])
  E4(["E4: passed through"])
  E5(["E5: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4 err
```

## Endings

| End | Result           | When                                                                      | The caller receives                                          | Proved by                                                                                                                                                                           |
| --- | ---------------- | ------------------------------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error`    | `--reason` is missing or blank.                                           | Exit 2 and "--reason is required."                           | none                                                                                                                                                                                |
| E2  | `usage error`    | No tenant has the name.                                                   | Exit 2 and the name.                                         | none                                                                                                                                                                                |
| E3  | `usage error`    | Several backends hold a tenant of that name.                              | Exit 2; the message asks for `--backend`.                    | none                                                                                                                                                                                |
| E4  | `passed through` | The deployment refuses the action, for example for an id that is unknown. | The exit code of the error kind; an unknown id gives exit 6. | [operator-socket.test.ts](../../test/operator-socket.test.ts): "a tenant is worked in only after tenant enter: --tenant is refused before it, served after, not found when unknown" |
| E5  | `ok`             | The entry is recorded.                                                    | Exit 0 and the answer.                                       | [operator-socket.test.ts](../../test/operator-socket.test.ts): "a tenant is worked in only after tenant enter: --tenant is refused before it, served after, not found when unknown" |

<!-- src: packages/cli/src/commands/tenant/enter.ts:1-55, packages/cli/src/commands/tenant/tenant-id-of.ts:1-40, packages/cli/test/operator-socket.test.ts:1-299 -->

## Steps

- **S1** The flag `--reason` must not be blank.
- **S2** A TypeID starting `tnt_` is used as it is; a name is looked up with `core.tenant.query`, narrowed by `--backend` or the profile backend.
- **S3** Two rows with the same name in several backends need `--backend`.
- **S4** The action `core.tenant.enter` is sent with the id and the reason; the entry lasts 12 hours, enforced by core.

<!-- src: packages/cli/src/commands/tenant/enter.ts:1-55, packages/cli/src/commands/tenant/tenant-id-of.ts:1-40 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/tenant/enter.ts:1-55, packages/cli/src/commands/tenant/tenant-id-of.ts:1-40 -->

## Where to go next

- [List tenants](list-tenants.md): shows the tenants.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
