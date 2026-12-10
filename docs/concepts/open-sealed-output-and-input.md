# Open sealed output and input

<!-- page: template=flow-page/1 head=a1eff492 -->

A replay opens the secret members of a stored output for its submitter, and a job opens its stored input before it runs.

<!-- src: packages/core/src/write-path/open-command-output.ts:14-30, packages/core/src/write-path/open-secret-members.ts:46-61, packages/core/src/write-path/open-personal-members.ts:27-52, packages/core/src/worker/prepare-action-job.ts:66-112 -->

Reached from: [Seal and open write-path data](seal-and-open-write-path-data.md), [Take the receipt of a command](take-the-receipt-of-a-command.md), [Take and run a job batch](take-and-run-a-job-batch.md).

A personal member holds a value about a data subject, sealed as an envelope under that subject's key. A job's input opens personal members first, then secret members.

## Diagram

```mermaid
flowchart TD
  START(["A replay or a job opens stored data"])
  S1{"Personal member holds an envelope?"}
  S2{"Key of the subject still exists?"}
  S3{"Envelope was sealed for this job?"}
  S4{"Secret member holds sealed text?"}
  S5{"Value key opens it for this binding?"}
  E1(["E1: continues"])
  E2(["E2: core.key_destroyed 404"])
  E3(["E3: core.conflict 409"])
  START --> S1
  S1 -->|"yes"| S2
  S1 -->|"no"| S4
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E1
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E2,E3 err
```

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `continues` | Every sealed member opens, or a member holds no sealed text and passes unchanged. | The replay answers the plaintext of the output; a job runs with its input opened. | [seal-command-output.test.ts](../../packages/core/src/write-path/seal-command-output.test.ts): "a secret member is sealed under outcome.<name> and opened for the replay"; [worker-sealed-outcome.test.ts](../../packages/testing/test/kernel/worker-sealed-outcome.test.ts): "the job row holds the secret sealed while it waits, and the worker runs with the plaintext" |
| E2 | `core.key_destroyed` | The data key of a personal member's subject is destroyed. | No HTTP answer. The job ends at once and never runs again, with no retry; the code alone is stored. | [erasure-sealed-queues.test.ts](../../packages/testing/test/kernel/erasure-sealed-queues.test.ts): "a command job of another principal about the erased subject ends failed with core.key_destroyed, and so does its receipt" |
| E3 | `core.conflict` | A value key is gone, or a text or envelope was sealed for another command, job or member. | 409: "The stored output can no longer be read; send the command again with a new command id." For a job: "The stored input of this job can no longer be read." | [seal-command-output.test.ts](../../packages/core/src/write-path/seal-command-output.test.ts): "a destroyed key answers conflict"; [seal-command-output.test.ts](../../packages/core/src/write-path/seal-command-output.test.ts): "a text sealed for another command or member does not open and answers conflict" |

<!-- src: packages/core/src/write-path/open-personal-members.ts:27-52, packages/core/src/write-path/personal-key-destroyed.ts:14-21, packages/core/src/errors/core-error-codes.ts:148-151, packages/core/src/write-path/open-secret-members.ts:10-27, packages/core/src/write-path/open-command-output.ts:14-30, packages/core/src/worker/prepare-action-job.ts:80-110, packages/core/src/write-path/seal-command-output.test.ts:60, packages/core/src/write-path/seal-command-output.test.ts:96, packages/core/src/write-path/seal-command-output.test.ts:114, packages/testing/test/kernel/erasure-sealed-queues.test.ts:78, packages/testing/test/kernel/worker-sealed-outcome.test.ts:71 -->

## Steps

- **S1** `openPersonalMembers` looks at each personal member of the input schema. A value that is no `$kwe` envelope passes unchanged.
- **S2** The key is read by the envelope's key id. A missing key means the subject was erased, and `PersonalKeyDestroyed` is thrown.
- **S3** The envelope is bound to the job's command id and the member name. One sealed for another job does not open and is a `conflict`.
- **S4** `openSecretMembers` looks at each secret member, and at the items of a list of secrets. A `{ ref }` member and a text that is no `kwv1` pass unchanged.
- **S5** The value key opens the text against the entity, id and field it was sealed under. For a receipt that is `core.commandReceipt`, the command id and `outcome.<member>`.

<!-- src: packages/core/src/write-path/open-personal-members.ts:27-52, packages/core/src/write-path/open-secret-members.ts:10-27, packages/core/src/write-path/open-secret-members.ts:46-61, packages/core/src/write-path/open-command-output.ts:14-30, packages/core/src/worker/prepare-action-job.ts:80-110 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/write-path/open-secret-members.ts:46-61 -->

## Where to go next

- [Seal and open write-path data](seal-and-open-write-path-data.md): how the values were sealed.
- [Take the receipt of a command](take-the-receipt-of-a-command.md): the replay that opens an output.
- [Take and run a job batch](take-and-run-a-job-batch.md): the job that opens its input.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
