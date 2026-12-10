# Apply framework steps

<!-- page: template=flow-page/1 head=a1eff492 -->

A provision brings the framework track of one namespace root up to date: recorded steps are checked, missing steps run, and each step is recorded.

<!-- src: packages/data/src/sql/postgres/apply-framework-steps.ts:21-89 -->

Reached from: [Data flows](README.md), [@keelwerk/data](../../README.md), [Provision a namespace](provision-a-namespace.md).

## Diagram

```mermaid
flowchart TD
  START(["A provision applies the framework track"])
  S1{"Namespace root is usable?"}
  S2{"Root exists already?"}
  S3{"Root holds kw_migrations?"}
  S4["Read the recorded steps"]
  S5{"A recorded step has another checksum?"}
  S6["Run and record each missing step"]
  E1(["E1: refused at set-up"])
  E2(["E2: core.conflict 409"])
  E3(["E3: core.conflict 409"])
  E4(["E4: ok 200"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| S6
  S2 -->|"yes"| S3
  S3 -->|"no"| E2
  S3 -->|"yes"| S4
  S4 --> S5
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E4 ok
  class E1,E2,E3 err
```

## Endings

| End | Result              | When                                                          | The caller receives                                                                                                                                            | Proved by                                                                                                                                                                                                                                                |
| --- | ------------------- | ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `refused at set-up` | The namespace root is not a usable schema name.               | A `TypeError`: "namespace root" and the root "is not a usable schema name". A root is a lower-case name of up to 63 characters that does not start with `pg_`. | `packages/data/src/sql/postgres/assert-namespace-root.ts:9-10`                                                                                                                                                                                           |
| E2  | `core.conflict`     | An existing root has no `kw_migrations` table.                | 409, a `KeelwerkError` of kind `conflict`: the root "is not a keelwerk namespace: it has no kw_migrations".                                                    | [pglite-framework-steps.test.ts](../../test/pglite-framework-steps.test.ts): "a schema without kw_migrations refuses with conflict"                                                                                                                      |
| E3  | `core.conflict`     | A recorded step has another checksum than the build computes. | 409, a `KeelwerkError` of kind `conflict`: the framework step and the root "changed after it was applied".                                                     | [pglite-framework-steps.test.ts](../../test/pglite-framework-steps.test.ts): "a recorded step with another checksum refuses with conflict"                                                                                                               |
| E4  | `ok`                | The track is up to date.                                      | The ids of the steps whose SQL ran, in order; empty when every step was recorded already or recognised.                                                        | [pglite-framework-steps.test.ts](../../test/pglite-framework-steps.test.ts): "provision again changes nothing"; [pglite-framework-steps.test.ts](../../test/pglite-framework-steps.test.ts): "a fresh namespace records both steps at the adapter clock" |

<!-- src: packages/data/src/sql/postgres/apply-framework-steps.ts:33, packages/data/src/sql/postgres/apply-framework-steps.ts:43-62, packages/data/src/sql/postgres/apply-framework-steps.ts:88, packages/data/src/sql/postgres/assert-namespace-root.ts:9-10, packages/data/test/pglite-framework-steps.test.ts:85, packages/data/test/pglite-framework-steps.test.ts:159, packages/data/test/pglite-framework-steps.test.ts:178, packages/data/test/pglite-framework-steps.test.ts:232 -->

## Steps

- **S1** `assertNamespaceRoot` validates the root; the control root also takes the control tables.
- **S2** A fresh root, one that did not exist, skips the reads of the history.
- **S3** The check uses `to_regclass` on the root's `kw_migrations`.
- **S4** The recorded steps of the framework track are read as id and checksum. A recorded id that this build does not know is left alone.
- **S5** The checksum is the SHA-256 of the step's statements rendered at a template root.
- **S6** A step with no row whose marker table exists is recorded without running: the root was created before the step, or its history was emptied. Any other step runs its statements, then its grants when a role is set. The row stores the duration, which is 0 for a recognised step or one with no statement.

<!-- src: packages/data/src/sql/postgres/apply-framework-steps.ts:33-88, packages/data/src/sql/postgres/framework-step-checksum.ts:13-18 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/data/src/sql/postgres/apply-framework-steps.ts:33-88, packages/data/src/sql/postgres/framework-step-checksum.ts:13-18 -->

## Where to go next

- [Provision a namespace](provision-a-namespace.md): the flow that calls this one.
- [Data flows](README.md): every flow of this package.
- [@keelwerk/data](../../README.md): what the package adds and how to use it.
