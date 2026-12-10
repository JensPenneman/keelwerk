# Check the holds on an erasure

<!-- page: template=flow-page/1 head=a1eff492 -->

A rule that denies the erasure, or a flag or rule that cannot be read, holds the erasure back until the operator lifts it or the read works.

<!-- src: packages/core/src/subjects/admit-erasure.ts:93-135 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Admit an erasure request](admit-an-erasure-request.md).

Only a rule that targets `core.eraseSubject` is asked; a rule over a selector of actions was applied when the request was accepted. The requester is the actor of the job. Messages name neither the rule nor the subject.

<!-- src: packages/core/src/subjects/admit-erasure.ts:93-96, packages/core/src/subjects/admit-erasure.ts:20-36 -->

## Diagram

```mermaid
flowchart TD
  START(["An erasure job asks for holds"])
  S1{"Flag snapshot is built?"}
  S2{"Rule gate is evaluated?"}
  S3{"A rule denies the erasure?"}
  S4{"A flag read is stale or in error?"}
  E1(["E1: core.unavailable 503"])
  E2(["E2: core.unavailable 503"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: core.unavailable 503"])
  E5(["E5: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| E3
  S3 -->|"no"| S4
  S4 -->|"yes"| E4
  S4 -->|"no"| E5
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
| E1 | `core.unavailable` | Building the flag snapshot throws. | 503: "Something that holds erasures cannot be read; the erasure starts once it can." A warning logs the command id and `flag`. | none |
| E2 | `core.unavailable` | Evaluating the gate throws. | 503 with the same message; the warning logs `rule`. | none |
| E3 | `core.unavailable` | A matching rule has the effect `deny`. | 503: "A rule holds this erasure; it starts once the rule lets go." | none |
| E4 | `core.unavailable` | A flag a rule read answered with the reason `STALE` or `ERROR`. | 503 with the message of E1; the warning logs `flag`. | none |
| E5 | `continues` | No hold is in force. | No answer is sent here; the erasure may start. | none |

<!-- src: packages/core/src/subjects/admit-erasure.ts:65-70, packages/core/src/subjects/admit-erasure.ts:99-114, packages/core/src/subjects/admit-erasure.ts:115-126, packages/core/src/subjects/admit-erasure.ts:127-129, packages/core/src/subjects/admit-erasure.ts:130-135 -->

## Steps

- **S1** The flags come from the process's flag providers, after the targeting cache is fresh. With only the declared defaults a hold on a flag would not hold.
- **S2** The gate is evaluated for the transport `runtime`, with the input `subjectId` and `reason`.
- **S3** A hold in force at this read holds the erasure; one that begins after it does not.
- **S4** A flag that answered its default because its rows were stale or its provider failed cannot show whether a hold is on, so the erasure waits.

<!-- src: packages/core/src/subjects/admit-erasure.ts:97-114, packages/core/src/subjects/admit-erasure.ts:115-126, packages/core/src/subjects/admit-erasure.ts:20-36, packages/core/src/subjects/admit-erasure.ts:130-134 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/subjects/admit-erasure.ts:93-135 -->

## Where to go next

- [Admit an erasure request](admit-an-erasure-request.md): the page that calls this check.
- [Record an erasure](record-an-erasure.md): the step that follows once nothing holds the erasure.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
