# Print a completion script

<!-- page: template=flow-page/1 head=a1eff492 -->

A developer prints a shell completion script for bash, zsh or fish; the script calls back into the keelwerk binary.

<!-- src: packages/cli/src/commands/completion/completion-command.ts:1-40, packages/cli/src/commands/completion/completion-script.ts:1-36 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md).

## Diagram

```mermaid
flowchart TD
  START(["A developer runs completion"])
  S1{"Shell is bash, zsh or fish?"}
  S2["Print the script"]
  E1(["E1: usage error exit 2"])
  E2(["E2: ok exit 0"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> E2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2 ok
  class E1 err
```

## Endings

| End | Result        | When                                     | The caller receives                           | Proved by                                                                                                                                                                                                                                             |
| --- | ------------- | ---------------------------------------- | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | The shell is none of bash, zsh and fish. | Exit 2 and a message naming the three shells. | [completion.test.ts](../../test/completion.test.ts): "completion prints a script per shell that calls back into the binary"                                                                                                                           |
| E2  | `ok`          | The shell is known.                      | Exit 0 and the script on standard output.     | [completion.test.ts](../../test/completion.test.ts): "completion prints a script per shell that calls back into the binary"; [completion.test.ts](../../test/completion.test.ts): "__complete answers from the cached surface without a network call" |

<!-- src: packages/cli/src/commands/completion/completion-command.ts:1-40, packages/cli/src/commands/completion/completion-script.ts:1-36, packages/cli/test/completion.test.ts:1-41 -->

## Steps

- **S1** The shell is the one positional argument.
- **S2** The script asks the hidden command `__complete`, which answers from the cached surface without a network call.

<!-- src: packages/cli/src/commands/completion/completion-command.ts:1-40, packages/cli/src/commands/completion/completion-script.ts:1-36 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/commands/completion/completion-command.ts:1-40, packages/cli/src/commands/completion/completion-script.ts:1-36 -->

## Where to go next

- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
