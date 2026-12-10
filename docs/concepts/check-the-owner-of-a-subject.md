# Check the owner of a subject

<!-- page: template=flow-page/1 head=a1eff492 -->

A module may erase the id of its own row as a subject only when nothing but that row holds the id.

<!-- src: packages/core/src/subjects/check-own-subject-erasure.ts:8-37 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Admit an erasure request](admit-an-erasure-request.md).

A row created with a copied id cannot be used to erase someone else, because a subject that another row or stream holds is refused.

<!-- src: packages/core/src/subjects/check-own-subject-erasure.ts:8-16 -->

## Diagram

```mermaid
flowchart TD
  START(["An own-subject erasure is admitted"])
  S1{"A reference names another stream?"}
  S2{"Another row has it as data subject?"}
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"yes"| E2
  S2 -->|"no"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E3 neutral
  class E1,E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | A reference of the subject names a stream other than the row. | 500 with details naming the request: "the subject is held by something other than this row". The message never repeats the id. | none |
| E2 | `core.request_not_allowed` | A live row of any module has the id as its data subject, and it is not the row. | 500 with the same reason. | none |
| E3 | `continues` | Nothing but the row holds the id. | No answer is sent here; admission goes on to the holds check. | none |

<!-- src: packages/core/src/subjects/check-own-subject-erasure.ts:22-28, packages/core/src/subjects/check-own-subject-erasure.ts:29-36, packages/core/src/subjects/check-own-subject-erasure.ts:37, packages/core/src/interpreter/refuse-request.ts:8-15 -->

## Steps

- **S1** At most 2 references of the subject are read. The row itself may be the only one.
- **S2** At most 2 live rows owned by the subject are read; the row itself may be erased or archived already.

<!-- src: packages/core/src/subjects/check-own-subject-erasure.ts:27, packages/core/src/subjects/check-own-subject-erasure.ts:29-36 -->

## Settings and limits

- At most 2 references and 2 owned rows are read.

<!-- src: packages/core/src/subjects/check-own-subject-erasure.ts:27-35 -->

## Where to go next

- [Admit an erasure request](admit-an-erasure-request.md): the page that calls this check and turns its refusal into a wait.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
