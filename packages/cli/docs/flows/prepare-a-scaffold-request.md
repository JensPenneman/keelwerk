# Prepare a scaffold request

<!-- page: template=flow-page/1 head=a1eff492 -->

The command new turns a kind, a reference and flags into a checked request, and finds the module the part belongs to.

<!-- src: packages/cli/src/commands/new/prepare-request.ts:1-130, packages/cli/src/scaffold/locate-reference.ts:1-41 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Create a part](create-a-part.md).

## Diagram

```mermaid
flowchart TD
  START(["The new command starts"])
  S1{"Kind is scaffolded?"}
  S2{"Kind is known?"}
  S3{"Licence is printable text?"}
  S4{"List flags are kebab-case ids?"}
  S5{"Scope looks like @name?"}
  S6{"Placement flags fit the kind?"}
  S7{"Module of the part found?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: usage error exit 2"])
  E4(["E4: usage error exit 2"])
  E5(["E5: usage error exit 2"])
  E6(["E6: usage error exit 2"])
  E7(["E7: usage error exit 2"])
  E8(["E8: continues"])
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
  S6 -->|"no"| E6
  S6 -->|"yes"| S7
  S7 -->|"no"| E7
  S7 -->|"yes"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3,E4,E5,E6,E7 err
  class E8 neutral
```

## Endings

| End | Result        | When                                                                    | The caller receives                                        | Proved by                                                                                               |
| --- | ------------- | ----------------------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | The kind is `stream`, `topic` or `version-change`.                      | Exit 2; the message lists the kinds the command scaffolds. | `packages/cli/src/commands/new/prepare-request.ts:61-65`                                                |
| E2  | `usage error` | The kind is none of the known kinds.                                    | Exit 2; the message lists the known kinds.                 | `packages/cli/src/commands/new/prepare-request.ts:66-68`                                                |
| E3  | `usage error` | `--license` is empty, or holds a character that is not printable ASCII. | Exit 2; nothing is written.                                | [new.test.ts](../../test/new.test.ts): "--license refuses %j and writes nothing"                        |
| E4  | `usage error` | A listed id is not kebab-case.                                          | Exit 2 and the flag and the id.                            | [new.test.ts](../../test/new.test.ts): "a module id that is not kebab-case is a usage mistake"          |
| E5  | `usage error` | `--scope` does not look like @name.                                     | Exit 2 and the given scope.                                | none                                                                                                    |
| E6  | `usage error` | `--from` or `--when` is given with another kind.                        | Exit 2 and the kind.                                       | none                                                                                                    |
| E7  | `usage error` | No searched folder holds the module.                                    | Exit 2; the message names the folders searched.            | [new-parts.test.ts](../../test/new-parts.test.ts): "refusals name what to do first"                     |
| E8  | `continues`   | Every check passes.                                                     | The command goes on to plan the files.                     | [new-parts.test.ts](../../test/new-parts.test.ts): "the reference of the module is found without --dir" |

<!-- src: packages/cli/src/commands/new/prepare-request.ts:1-130, packages/cli/src/scaffold/locate-reference.ts:1-41, packages/cli/src/scaffold/later-kinds.ts:1-6, packages/cli/src/scaffold/new-kinds.ts:1-20, packages/cli/src/scaffold/parse-reference.ts:1-28, packages/cli/test/new.test.ts:1-327, packages/cli/test/new-parts.test.ts:1-246, packages/cli/src/commands/new/prepare-request.ts:61-68 -->

## Steps

- **S1** The kinds `stream`, `topic` and `version-change` are named and refused.
- **S2** The known kinds are listed in the message.
- **S3** `--license` must be printable ASCII; without it the root `package.json` licence is inherited.
- **S4** The flags `--requires`, `--optional`, `--when`, `--modules`, `--from` and `--app` take module ids.
- **S5** `--scope` must match `@[a-z0-9-]+`; without it the scope comes from the workspace.
- **S6** `--from` and `--when` place only an action, a rule or a reaction.
- **S7** A module, app or script needs no existing module. Any other kind searches `--dir`, `modules/<id>`, `packages/module-<id>` and the current folder for a `src/base.ts` that declares the id.

<!-- src: packages/cli/src/commands/new/prepare-request.ts:1-130, packages/cli/src/scaffold/locate-reference.ts:1-41, packages/cli/src/scaffold/workspace-facts.ts:1-74, packages/cli/src/scaffold/root-license.ts:1-16 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/new/prepare-request.ts:1-130, packages/cli/src/scaffold/locate-reference.ts:1-41, packages/cli/src/scaffold/workspace-facts.ts:1-74, packages/cli/src/scaffold/root-license.ts:1-16 -->

## Where to go next

- [Plan and write the files of a part](plan-and-write-the-files-of-a-part.md): the next step of the command.
- [Create a part](create-a-part.md): the whole command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
