# Assemble the input of a call

<!-- page: template=flow-page/1 head=a1eff492 -->

The command call builds the input of the action from `--input`, flags, positional arguments and standard input.

<!-- src: packages/cli/src/routes/assemble-input.ts:1-83 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Call an action](call-an-action.md).

## Diagram

```mermaid
flowchart TD
  START(["The call command has its flags"])
  S1["Read the whole input"]
  S2{"Input is an object or flags absent?"}
  S3["Set flags and positionals"]
  S4{"Secrets given or prompted?"}
  S5{"If-version given when required?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: usage error exit 2"])
  E4(["E4: continues"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3 err
  class E4 neutral
```

## Endings

| End | Result        | When                                                            | The caller receives                                                                  | Proved by                                                                                                                                                                                                  |
| --- | ------------- | --------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | `--input` is not a JSON object and flags are given as well.     | Exit 2 and the message "--input must be a JSON object when flags are given as well." | none                                                                                                                                                                                                       |
| E2  | `usage error` | A secret field is missing and standard input is not a terminal. | Exit 2; the message names the field and its flag.                                    | [failures.test.ts](../../test/failures.test.ts): "a missing secret with a terminal on stdout but not on stdin is a usage error naming the flag"                                                            |
| E3  | `usage error` | The input requires `ifVersion` and `--if-version` is not given. | Exit 2 and the message "--if-version is required".                                   | [call.test.ts](../../test/call.test.ts): "a command whose input requires ifVersion refuses to run without --if-version (2)"                                                                                |
| E4  | `continues`   | The input is built.                                             | The input, or nothing for an action without input, goes on to the request.           | [call.test.ts](../../test/call.test.ts): "an instance command takes the id first, then cli.positional, and --if-version"; [call.test.ts](../../test/call.test.ts): "a foreign field is given with --input" |

<!-- src: packages/cli/src/routes/assemble-input.ts:1-83, packages/cli/test/failures.test.ts:1-180, packages/cli/test/call.test.ts:1-293 -->

## Steps

- **S1** `--input` is a JSON text, `@file` or `-` for standard input; without it the input starts empty.
- **S2** An input that is not an object cannot take flag values.
- **S3** Each flag sets its path in a copy of the input; `--no-<name>` sets false; a positional fills its slot.
- **S4** A secret field is read from standard input with its flag, or prompted without echo when standard input is a terminal.
- **S5** `--if-version` is copied to the input member `ifVersion`.

<!-- src: packages/cli/src/routes/assemble-input.ts:1-83, packages/cli/src/routes/read-input-argument.ts:1-14 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/routes/assemble-input.ts:1-83, packages/cli/src/routes/read-input-argument.ts:1-14 -->

## Where to go next

- [Call an action](call-an-action.md): the whole command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
