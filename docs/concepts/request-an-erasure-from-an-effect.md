# Request an erasure from an effect

<!-- page: template=flow-page/1 head=a1eff492 -->

A decision that ends a row of its module asks for the erasure of that row's data subject; keelwerk writes the accepted receipt and the erasure job in the same unit.

<!-- src: packages/core/src/effects/run-erase-own-subject-effect.ts:8-26, packages/core/src/subjects/request-own-subject-erasure.ts:53-61 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Perform the effects of a decision](perform-the-effects-of-a-decision.md).

## Diagram

```mermaid
flowchart TD
  START(["A decision returns an eraseOwnSubject effect"])
  S1{"Unit is a tenant unit?"}
  S2{"Entity is the module's, with a data subject?"}
  S3{"Erasure command exists?"}
  S4{"Subject id fits the command input?"}
  S5{"A live row has the id?"}
  S6{"A receipt of the command id exists?"}
  S7["Write receipt, job and change record"]
  S8[["Admit an erasure request"]]
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.request_not_allowed 500"])
  E3(["E3: core.internal 500"])
  E4(["E4: core.validation 422"])
  E5(["E5: core.request_not_allowed 500"])
  E6(["E6: core.internal 500"])
  E7(["E7: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| E5
  S5 -->|"yes"| S6
  S6 -->|"yes"| E6
  S6 -->|"no"| S7
  S7 --> S8
  S8 --> E7
  click S8 href "admit-an-erasure-request.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E7 neutral
  class E1,E2,E3,E4,E5,E6 err
  class S8 link
```

Links in the diagram: [Admit an erasure request](admit-an-erasure-request.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The unit is a backend or deployment unit. | 500: "a subject is erased in a tenant". The unit rolls back. | [run-erase-own-subject-effect.test.ts](../../packages/core/src/effects/run-erase-own-subject-effect.test.ts): "C7: a subject is erased in a tenant: a backend or deployment unit refuses the request" |
| E2 | `core.request_not_allowed` | The entity is unknown, another module's, not a tenant entity, or has no data subject. | 500: it names no tenant entity with a data subject of the requesting module. | [run-erase-own-subject-effect.test.ts](../../packages/core/src/effects/run-erase-own-subject-effect.test.ts): "an entity of another module, an unknown one and one without a data subject are refused" |
| E3 | `core.internal` | The app has no `core.eraseSubject` command. | 500: the command is missing. | `packages/core/src/subjects/request-own-subject-erasure.ts:80-81` |
| E4 | `core.validation` | The row id does not fit the input of `core.eraseSubject`. | 422 with the issues of that input. | `packages/core/src/subjects/request-own-subject-erasure.ts:83-87` |
| E5 | `core.request_not_allowed` | No live row of the entity has the id. | 500: "it names no live row". Nothing is written. | `packages/core/src/effects/run-erase-own-subject-effect.ts:50-52` |
| E6 | `core.internal` | A receipt under the effect's kernel command id exists already. | 500: the receipt "exists already". | `packages/core/src/effects/run-erase-own-subject-effect.ts:53-55` |
| E7 | `continues` | The receipt is claimed and the job and change record are written. | This flow sends no answer; the request commits with the unit. | `packages/core/src/subjects/request-own-subject-erasure.ts:118-160` |

<!-- src: packages/core/src/subjects/request-own-subject-erasure.ts:67-87, packages/core/src/subjects/request-own-subject-erasure.ts:93, packages/core/src/subjects/request-own-subject-erasure.ts:118-160, packages/core/src/effects/run-erase-own-subject-effect.ts:50-55, packages/core/src/effects/run-erase-own-subject-effect.test.ts:29, packages/core/src/effects/run-erase-own-subject-effect.test.ts:37 -->

## Steps

- **S1** Only a tenant unit takes the request.
- **S2** The entity must belong to the requesting module and hold its data subject in a field or path.
- **S4** The input is the canonical subject id with the reason `retention`.
- **S5** A row that is archived still counts; an erased row does not.
- **S6** The effect's kernel command id names the receipt, so a unit that repeats rolls its receipt and job back with it.
- **S7** The receipt is `accepted`, and the job runs `core.eraseSubject` under `<module>.system` with the erasure retry. The receipt carries no address or user agent.
- **S8** The job asks whether the erasure may start when it runs: a rule that denies it, or another row that holds the subject, makes it wait and retry. No allow rule is needed.

<!-- src: packages/core/src/subjects/request-own-subject-erasure.ts:67-79, packages/core/src/subjects/request-own-subject-erasure.ts:82-92, packages/core/src/subjects/request-own-subject-erasure.ts:106-143, packages/core/src/effects/run-erase-own-subject-effect.ts:8-26, packages/core/src/subjects/check-own-subject-erasure.ts:17-37 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/effects/run-erase-own-subject-effect.ts:27-56 -->

## Where to go next

- [Admit an erasure request](admit-an-erasure-request.md): what the job checks when it starts.
- [Perform the effects of a decision](perform-the-effects-of-a-decision.md): the step that runs this effect.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
