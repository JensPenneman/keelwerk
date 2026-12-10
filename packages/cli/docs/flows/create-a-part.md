# Create a part

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer scaffolds one part, such as an action or a module, where its reference puts it; files are created and none is edited.

<!-- src: packages/cli/src/commands/new/new.ts:1-33, packages/cli/src/commands/new/run-new.ts:1-28, packages/cli/src/commands/new/module-new-command.ts:1-21 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs new"])
  S1[["Prepare a scaffold request"]]
  S2[["Plan and write the files"]]
  E1(["E1: ok exit 0"])
  START --> S1
  S1 --> S2
  S2 --> E1
  click S1 href "prepare-a-scaffold-request.md"
  click S2 href "plan-and-write-the-files-of-a-part.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
  class S1,S2 link
```

Links in the diagram: [Prepare a scaffold request](prepare-a-scaffold-request.md), [Plan and write the files](plan-and-write-the-files-of-a-part.md).

## Endings

| End | Result | When                  | The caller receives                                                                            | Proved by                                                                                                                                                                                              |
| --- | ------ | --------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| E1  | `ok`   | The request is valid. | Exit 0; a "create <path>" or "would create <path>" line per file, then the hand edits to make. | [new.test.ts](../../test/new.test.ts): "--requires and --optional shape the base, the references and the toggle type tests"; [new.test.ts](../../test/new.test.ts): "keelwerk module new is the alias" |

<!-- src: packages/cli/src/commands/new/new.ts:1-33, packages/cli/src/commands/new/run-new.ts:1-28, packages/cli/src/commands/new/module-new-command.ts:1-21, packages/cli/test/new.test.ts:1-327 -->

## Steps

- **S1** The kind, the reference and the flags become one request; `module new` is an alias for `new module`.
- **S2** The template plans the files; they are written unless `--dry-run` is given; hand edits that no new file can hold are printed.

<!-- src: packages/cli/src/commands/new/new.ts:1-33, packages/cli/src/commands/new/run-new.ts:1-28, packages/cli/src/commands/new/module-new-command.ts:1-21 -->

## Settings and limits

- The kinds are module, entity, action, rule, flag, error, service, reaction, contribution, condition, lib, shape, effect, executor, schedule, app and script.

<!-- src: packages/cli/src/scaffold/new-kinds.ts:1-20 -->

## Where to go next

- [Create a project](create-a-project.md): creates a module and an app of its own.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
