# Record an erasure

<!-- page: template=flow-page/1 head=a1eff492 -->

An admitted erasure is appended to the control ledger and to every ledger sink, and its job completes.

<!-- src: packages/core/src/subjects/start-erasure.ts:117-153 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Start an erasure](start-an-erasure.md).

The record holds the tenant, the canonical subject, the time, the requester, the reason and the command id. The command's receipt stays `accepted` until the last step has finished.

<!-- src: packages/core/src/subjects/start-erasure.ts:20-39, packages/core/src/subjects/start-erasure.ts:136-144 -->

## Diagram

```mermaid
flowchart TD
  START(["An erasure job passed its checks"])
  S1[["Admit an erasure request"]]
  S2{"Admission held the erasure?"}
  S3["Append the record to the control ledger"]
  S4{"A ledger sink refuses the record?"}
  S5["Complete the job"]
  E1(["E1: passed through"])
  E2(["E2: core.unavailable 503"])
  E3(["E3: succeeded"])
  START --> S1
  S1 --> S2
  S2 -->|"yes"| E1
  S2 -->|"no"| S3
  S3 --> S4
  S4 -->|"yes"| E2
  S4 -->|"no"| S5
  S5 --> E3
  click S1 href "admit-an-erasure-request.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3 neutral
  class E2 err
  class S1 link
```

Links in the diagram: [Admit an erasure request](admit-an-erasure-request.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | Admission throws: a hold, or a refusal of the request. | No HTTP answer; the error of admission, unchanged. The job tries again and records nothing. | [start-erasure.test.ts](../../packages/core/src/subjects/start-erasure.test.ts): "an operator's erasure is admitted by the hold check right before its record, and one that is put off records nothing" |
| E2 | `core.unavailable` | A ledger sink refuses the record. | No HTTP answer; the attempt fails with "A ledger sink refused the erasure record." and is tried again. | none |
| E3 | `succeeded` | The control ledger and every sink took the record. | No HTTP answer; the job completes. | [start-erasure.test.ts](../../packages/core/src/subjects/start-erasure.test.ts): "the accepted receipt lets it record the erasure and complete the job" |

<!-- src: packages/core/src/subjects/start-erasure.ts:117-135, packages/core/src/subjects/start-erasure.ts:145-152, packages/core/src/subjects/start-erasure.ts:153, packages/core/src/subjects/start-erasure.test.ts:177, packages/core/src/subjects/start-erasure.test.ts:221 -->

## Steps

- **S1** Admission runs directly before the record, which is the point of no return.
- **S2** A hold ends the attempt; the job is tried again for as long as the hold lasts.
- **S3** The record is appended to the control store's ledger first. A record appended twice is harmless: readers keep the first record of a command id.
- **S4** Each sink in `ledgers` takes the record in turn.
- **S5** The job completes with the outcome `succeeded`.

<!-- src: packages/core/src/subjects/start-erasure.ts:107-135, packages/core/src/subjects/start-erasure.ts:20-39, packages/core/src/subjects/start-erasure.ts:145-153 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/subjects/start-erasure.ts:117-153 -->

## Where to go next

- [Erase a subject](erase-a-subject.md): the steps that follow the record.
- [Admit an erasure request](admit-an-erasure-request.md): what holds an erasure back.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
