# Check load visibility and authority

<!-- page: template=flow-page/1 head=a1eff492 -->

Before a load reads any row, the interpreter checks that the entity exists, that the load may lock, that the asking module may see the entity's module and that its scope is reachable.

<!-- src: packages/core/src/interpreter/assert-load-visible.ts:10-37, packages/core/src/interpreter/answer-load.ts:68-114 -->

Reached from: [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md).

A load is a request for rows of one entity, written `ctx.load.<module>.<entity>.<operation>`. Its authority is the module whose context built it, so a service called from another module loads as its own module.

## Diagram

```mermaid
flowchart TD
  START(["A handler yields a load"])
  S1{"Entity is in the app?"}
  S2{"Load locks outside decide and react?"}
  S3{"Authority sees the entity's module?"}
  S4{"Entity scope reachable from the unit?"}
  S5["Pick the unit to read in"]
  S6["Read under the module or caller view"]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: core.request_not_allowed 500"])
  E4(["E4: core.request_not_allowed 500"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 --> S6
  S6 --> E5
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5 neutral
  class E1,E2,E3,E4 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The load names a module and entity that the app does not have. | 500: the load "is not allowed here", with the entity named. | none |
| E2 | `core.request_not_allowed` | The load locks rows (`forUpdate`) in a form other than `decide` or `react`. | 500: "a" form "does not lock rows". | none |
| E3 | `core.request_not_allowed` | The authority module is unknown, or the entity's module is not among its visible modules. | 500: the authority "may not load" the entity: "it is neither the module itself nor one of its dependencies". | [run-read-refusals.test.ts](../../packages/testing/test/kernel/run-read-refusals.test.ts): "a hand-built load that claims another module as its authority is refused"; [drive.test.ts](../../packages/testing/test/drive.test.ts): "a load outside the visible module set is refused with core.request_not_allowed" |
| E4 | `core.request_not_allowed` | The entity's tenancy is neither `invocation` nor the unit's scope level, and is not `backend` data read from a tenant unit. | 500: the entity "is" its tenancy "data and a" scope level "unit does not reach it". | [run-read-scopes.test.ts](../../packages/testing/test/kernel/run-read-scopes.test.ts): "a tenant entity from a backend scope is refused" |
| E5 | `continues` | Every check passes and the rows are read. | No answer is sent here; the operation's own page gives the answer. | [run-read.test.ts](../../packages/testing/test/kernel/run-read.test.ts): "positions are recorded in yield order" |

<!-- src: packages/core/src/interpreter/assert-load-visible.ts:20-36, packages/core/src/interpreter/answer-load.ts:73-88, packages/core/src/interpreter/answer-load.ts:101-113, packages/core/src/interpreter/refuse-request.ts:8-15, packages/testing/test/kernel/run-read-refusals.test.ts:34, packages/testing/test/drive.test.ts:115, packages/testing/test/kernel/run-read-scopes.test.ts:161, packages/testing/test/kernel/run-read.test.ts:165 -->

## Steps

- **S1** The entity is looked up as `<module>.<entity>` in the registry.
- **S2** A locking load is allowed only while a decision is made or a reaction runs. A read, prepare or source part cannot lock.
- **S3** The visible modules are the module itself, the modules it requires, its optional ones, the targets of its active contributions and the modules their conditions name.
- **S4** An entity of tenancy `invocation`, or of the unit's own level, is read in the unit. A `backend` entity read from a tenant unit is read in a read-only snapshot of the backend.
- **S5** The snapshot read is recorded with scope `backend`, so the position names the right scope.
- **S6** A module load reads with the module's authority. A `forCaller()` load is narrowed by the caller's read plan and masks hidden fields; each row is decoded for the authority.

<!-- src: packages/core/src/interpreter/assert-load-visible.ts:21-35, packages/core/src/interpreter/visible-modules.ts:4-17, packages/core/src/interpreter/answer-load.ts:73-88, packages/core/src/interpreter/answer-load.ts:103-131, packages/core/src/interpreter/record-load-position.ts:5-11 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/interpreter/assert-load-visible.ts:15-37 -->

## Where to go next

- [Answer a load by its operation](answer-a-load-by-its-operation.md): `byId`, `one`, `many`, `count` and `exists`.
- [Answer a query load](answer-a-query-load.md): a paged, sorted read.
- [Answer a draft with the interpreter](answer-a-draft-with-the-interpreter.md): how every request reaches its answerer.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
