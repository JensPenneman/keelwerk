# Plan and write the files of a part

<!-- page: template=flow-page/1 head=a1eff492 -->

The command new asks the template of the kind for its files, writes them without overwriting, and prints the edits only a person can make.

<!-- src: packages/cli/src/scaffold/plan-scaffold.ts:1-45, packages/cli/src/scaffold/write-scaffold.ts:1-33, packages/cli/src/commands/new/run-new.ts:1-28 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Create a part](create-a-part.md), [Prepare a scaffold request](prepare-a-scaffold-request.md).

## Diagram

```mermaid
flowchart TD
  START(["A scaffold request is ready"])
  S1{"Template accepts the request?"}
  S2{"Dry run?"}
  S3{"Every target file is new?"}
  S4["Write the files"]
  E1(["E1: usage error exit 2"])
  E2(["E2: ok exit 0"])
  E3(["E3: usage error exit 2"])
  E4(["E4: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| S3
  S2 -->|"yes"| E2
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 --> E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E4 ok
  class E1,E3 err
```

## Endings

| End | Result        | When                            | The caller receives                                         | Proved by                                                                                                                                                                                                          |
| --- | ------------- | ------------------------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `usage error` | A template refuses the request. | Exit 2; the message names what to do first.                 | [new-parts.test.ts](../../test/new-parts.test.ts): "refusals name what to do first"; [new-parts.test.ts](../../test/new-parts.test.ts): "an error of a kind outside the taxonomy is refused with every kind named" |
| E2  | `ok`          | `--dry-run` is given.           | Exit 0 and "would create <path>" lines; nothing is written. | [new.test.ts](../../test/new.test.ts): "--dry-run lists the files and writes none"                                                                                                                                 |
| E3  | `usage error` | A target file already exists.   | Exit 2; the message names the file; nothing is written.     | [new-parts.test.ts](../../test/new-parts.test.ts): "a file that exists is never overwritten"                                                                                                                       |
| E4  | `ok`          | The files are written.          | Exit 0, "create <path>" lines and the hand edits to make.   | [new-parts.test.ts](../../test/new-parts.test.ts): "every kind creates its file where the reference puts it and edits no existing file"                                                                            |

<!-- src: packages/cli/src/scaffold/plan-scaffold.ts:1-45, packages/cli/src/scaffold/write-scaffold.ts:1-33, packages/cli/src/commands/new/run-new.ts:1-28, packages/cli/test/new-parts.test.ts:1-246, packages/cli/test/new.test.ts:1-327 -->

## Steps

- **S1** Each kind has a template. A template refuses a request that needs a missing part, such as the entity of an action, or a value outside its choices.
- **S2** With `--dry-run` nothing is written.
- **S3** Every file is checked before the first is written; a file that exists stops the command.
- **S4** Each folder is created and each file written exclusively; no existing file is edited.

<!-- src: packages/cli/src/scaffold/plan-scaffold.ts:1-45, packages/cli/src/scaffold/write-scaffold.ts:1-33, packages/cli/src/commands/new/run-new.ts:1-28, packages/cli/src/scaffold/print-hand-edits.ts:1-9 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/scaffold/plan-scaffold.ts:1-45, packages/cli/src/scaffold/write-scaffold.ts:1-33, packages/cli/src/commands/new/run-new.ts:1-28, packages/cli/src/scaffold/print-hand-edits.ts:1-9 -->

## Where to go next

- [Create a part](create-a-part.md): the whole command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
