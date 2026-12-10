# Admit an erasure request

<!-- page: template=flow-page/1 head=a1eff492 -->

When an erasure job starts, admission holds it back while a row or a rule still holds the subject, and lets it go once nothing does.

<!-- src: packages/core/src/subjects/admit-erasure.ts:20-135 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Record an erasure](record-an-erasure.md).

An erasure erases a data subject: the person whose personal values keelwerk holds. Admission is the last check before the erasure is written to the ledger, and the ledger record cannot be undone. A held erasure ends with a retryable error, so the job tries again until nothing holds it.

<!-- src: packages/core/src/subjects/admit-erasure.ts:20-36, packages/core/src/subjects/erasure-retry.ts:9-13 -->

## Diagram

```mermaid
flowchart TD
  START(["An erasure job reaches admission"])
  S1{"Request names an entity the registry lacks?"}
  S2{"Erasure command is registered?"}
  S3{"Request names an entity?"}
  S4[["Check the owner of a subject"]]
  S5{"Ownership check refused?"}
  S6{"Refused as not allowed?"}
  S7[["Check the holds on an erasure"]]
  S8{"Holds check refused?"}
  E1(["E1: core.request_not_allowed 500"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: core.unavailable 503"])
  E5(["E5: passed through"])
  E6(["E6: continues"])
  START --> S1
  S1 -->|"yes"| E1
  S1 -->|"no"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S7
  S4 --> S5
  S5 -->|"no"| S7
  S5 -->|"yes"| S6
  S6 -->|"yes"| E3
  S6 -->|"no"| E4
  S7 --> S8
  S8 -->|"yes"| E5
  S8 -->|"no"| E6
  click S4 href "check-the-owner-of-a-subject.md"
  click S7 href "check-the-holds-on-an-erasure.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E5,E6 neutral
  class E1,E2,E3,E4 err
  class S4,S7 link
```

Links in the diagram: [Check the owner of a subject](check-the-owner-of-a-subject.md), [Check the holds on an erasure](check-the-holds-on-an-erasure.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.request_not_allowed` | The request names an entity that is not in the registry. | 500 with code `core.request_not_allowed`; details name the request and the reason. The job is refused for good. | [admit-erasure.test.ts](../../packages/core/src/subjects/admit-erasure.test.ts): "a request that names no entity is refused for good, not delayed" |
| E2 | `core.internal` | The command `core.eraseSubject` is not in the registry. | 500: "the command "core.eraseSubject" is missing". | none |
| E3 | `core.unavailable` | The ownership check refuses: another row holds the subject. | 503: "Another row holds this subject; the erasure starts once none does." The job tries again. | none |
| E4 | `core.unavailable` | Reading the ownership fails for any other reason. | 503: "Something that holds erasures cannot be read; the erasure starts once it can." A warning is logged. | none |
| E5 | `passed through` | The holds check refuses: a rule, a flag or the gate holds the erasure. | The retryable `core.unavailable` of the holds check, unchanged. | none |
| E6 | `continues` | Nothing holds the erasure. | No answer is sent here; the job goes on to write the ledger record. | none |

<!-- src: packages/core/src/subjects/admit-erasure.ts:59-62, packages/core/src/subjects/admit-erasure.ts:63-64, packages/core/src/subjects/admit-erasure.ts:87-90, packages/core/src/subjects/admit-erasure.ts:65-70, packages/core/src/subjects/admit-erasure.ts:83-86, packages/core/src/subjects/admit-erasure.ts:93-135, packages/core/src/interpreter/refuse-request.ts:8-15, packages/core/src/subjects/admit-erasure.test.ts:6 -->

## Steps

- **S1** A request for an entity that is not known is refused at once, and not tried again.
- **S2** The registry must hold the command `core.eraseSubject`.
- **S3** Only the request of a module for the id of its own row (`eraseOwnSubject`) names an entity; an operator's request names none.
- **S4** The ownership check runs in a read-only unit on the canonical subject.
- **S5** A refusal of the check is read for its code.
- **S6** The code `core.request_not_allowed` means another row holds the subject; any other error means the read itself failed.
- **S7** The holds check reads the rules and flags that target the erasure itself.
- **S8** Its refusal is handed on unchanged.

<!-- src: packages/core/src/subjects/admit-erasure.ts:59-64, packages/core/src/subjects/admit-erasure.ts:20-36, packages/core/src/subjects/admit-erasure.ts:71-91, packages/core/src/subjects/admit-erasure.ts:93-135 -->

## Settings and limits

- The job is tried again with exponential delays up to `1h`, with no limit on the number of tries (`erasureRetry`).

<!-- src: packages/core/src/subjects/erasure-retry.ts:9-13 -->

## Where to go next

- [Check the owner of a subject](check-the-owner-of-a-subject.md): what holds an own-subject erasure back.
- [Check the holds on an erasure](check-the-holds-on-an-erasure.md): rules and flags that hold an erasure.
- [Check the grant of an erasure](check-the-grant-of-an-erasure.md): the check made when the erasure is accepted.
- [Record an erasure](record-an-erasure.md): the step that follows admission.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
