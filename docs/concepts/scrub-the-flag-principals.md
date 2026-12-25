# Scrub the flag principals

<!-- page: template=flow-page/1 head=a1eff492 -->

An erasure removes the subject from the principals of every flag rule that names it, in one control command.

<!-- src: packages/core/src/subjects/scrub-flag-principals.ts:10-19 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Erase a subject](erase-a-subject.md).

A rule whose principals the erasure empties is dropped. It is never widened to the rest of its criteria. The subject is found in any spelling or case.

<!-- src: packages/core/src/subjects/scrub-flag-targeting.ts:7-12, packages/core/src/subjects/scrub-flag-targeting.ts:23-25 -->

## Diagram

```mermaid
flowchart TD
  START(["An erasure scrubs the flag rules"])
  S1["Read every core.flag row"]
  S2{"A targeting or previous names the subject?"}
  S3["Run the control command eraseFlagTargets"]
  E1(["E1: nothing to do"])
  E2(["E2: passed through"])
  E3(["E3: done"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"command fails"| E2
  S3 -->|"written"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1,E3 neutral
  class E2 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `nothing to do` | No `targeting` and no `previous` of any flag row names the subject. | No HTTP answer. No command runs; the function answers 0. | `packages/core/src/subjects/scrub-flag-principals.ts:36` |
| E2 | `passed through` | The control command fails. | The error of the command, unchanged. | `packages/core/src/subjects/scrub-flag-principals.ts:38-59` |
| E3 | `done` | The command wrote the changed rows. | No HTTP answer. The function answers the number of rows changed. | [scrub-flag-targeting.test.ts](../../packages/core/src/subjects/scrub-flag-targeting.test.ts): "a rule naming the erased subject and another keeps the other" |

<!-- src: packages/core/src/subjects/scrub-flag-principals.ts:36, packages/core/src/subjects/scrub-flag-principals.ts:38-59, packages/core/src/subjects/scrub-flag-principals.ts:60, packages/core/src/subjects/scrub-flag-targeting.test.ts:60 -->

## Steps

- **S1** The rows of `core.flag` come from the control store.
- **S2** Each row's `targeting` and `previous` are scrubbed. A row counts as changed when either result is a different object, so an unchanged rule set is never written.
- **S3** The rows are updated through the `core.flag` write path in one command. A flag row that is gone is skipped. With a `guard`, the units run through it, so a scrub abandoned at a deadline writes nothing.

<!-- src: packages/core/src/subjects/scrub-flag-principals.ts:26, packages/core/src/subjects/scrub-flag-principals.ts:27-35, packages/core/src/subjects/scrub-flag-principals.ts:37-59, packages/core/src/subjects/scrub-flag-targeting.ts:12-27 -->

## Settings and limits

- A flag rule names a subject for every tenant of its scope, so the scrub takes the subject out for all of them.
- The command id is made from the erasure's tenant, command id and subject, so a repeat after a crash answers the first run and no other erasure.

<!-- src: packages/core/src/subjects/flag-scrub-command-id.ts:5-17 -->

## Where to go next

- [Erase a subject](erase-a-subject.md): every step of an erasure.
- [Complete an erasure receipt](complete-an-erasure-receipt.md): the last step.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
