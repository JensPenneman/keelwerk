# Call an action

<!-- page: template=flow-page/1 head=a1eff492 -->

A caller invokes one action of the surface from the command line and gets its value, its receipt, or its stream of changes.

<!-- src: packages/cli/src/routes/run-action.ts:1-111, packages/cli/src/routes/build-action-routes.ts:1-78 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Run the command line](run-the-command-line.md).

## Diagram

```mermaid
flowchart TD
  START(["A caller runs call with a reference"])
  S1[["Check the flags of a call"]]
  S2{"Explain asked?"}
  S3[["Assemble the input of a call"]]
  S4{"Action is a subscription?"}
  S5[["Follow a subscription"]]
  S6["Send the invoke request"]
  S7{"Answer is ok?"}
  S8{"Receipt and --wait given?"}
  S9[["Wait for a receipt"]]
  S10{"Answer is ok?"}
  S11["Print the answer"]
  S12{"Wait for effects asked?"}
  S13[["Wait for effects"]]
  S14["Finish the command"]
  E1(["E1: cli.explain_unavailable exit 9"])
  E2(["E2: ok exit 0"])
  E3(["E3: passed through"])
  E4(["E4: ok exit 0"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| S3
  S2 -->|"yes"| E1
  S3 --> S4
  S4 -->|"no"| S6
  S4 -->|"yes"| S5
  S5 --> E2
  S6 --> S7
  S7 -->|"no"| E3
  S7 -->|"yes"| S8
  S8 -->|"no"| S11
  S8 -->|"yes"| S9
  S9 --> S10
  S10 -->|"no"| E3
  S10 -->|"yes"| S11
  S11 --> S12
  S12 -->|"no"| S14
  S12 -->|"yes"| S13
  S13 --> S14
  S14 --> E4
  click S1 href "check-the-flags-of-a-call.md"
  click S3 href "assemble-the-input-of-a-call.md"
  click S5 href "follow-a-subscription.md"
  click S9 href "wait-for-a-receipt.md"
  click S13 href "wait-for-effects.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E2,E4 ok
  class E1,E3 err
  class S1,S3,S5,S9,S13 link
```

Links in the diagram: [Check the flags of a call](check-the-flags-of-a-call.md), [Assemble the input of a call](assemble-the-input-of-a-call.md), [Follow a subscription](follow-a-subscription.md), [Wait for a receipt](wait-for-a-receipt.md), [Wait for effects](wait-for-effects.md).

## Endings

| End | Result                    | When                                                                        | The caller receives                                                  | Proved by                                                                                                                                                                                                       |
| --- | ------------------------- | --------------------------------------------------------------------------- | -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `cli.explain_unavailable` | `--explain` is given.                                                       | Exit 9 (not implemented).                                            | none                                                                                                                                                                                                            |
| E2  | `ok`                      | The action is a subscription and its stream ends or reaches the head.       | Exit 0 and one line of data per change; exit 130 after an interrupt. | [follow.test.ts](../../test/follow.test.ts): "stops at head without --follow: the changes up to now are printed as NDJSON, exit 0"                                                                              |
| E3  | `passed through`          | The deployment answers with an error, to the first or the replayed request. | The exit code of the error kind and its message.                     | [wait.test.ts](../../test/wait.test.ts): "a failed receipt replays the stored error and the command exits with its kind"                                                                                        |
| E4  | `ok`                      | The command is answered and any wait ends well.                             | Exit 0 and the value, the receipt line or nothing.                   | [call.test.ts](../../test/call.test.ts): "--async asks for a receipt and prints the command id"; [call.test.ts](../../test/call.test.ts): "the fixture covers a flag for each input kind and sends wire values" |

<!-- src: packages/cli/src/routes/run-action.ts:1-111, packages/cli/src/routes/follow-subscription.ts:1-49, packages/cli/src/routes/wait-for-receipt.ts:1-75, packages/cli/src/routes/wait-effects.ts:1-137, packages/cli/test/follow.test.ts:1-293, packages/cli/test/wait.test.ts:1-170, packages/cli/test/call.test.ts:1-293 -->

## Steps

- **S1** The flags `--async`, `--wait`, `--wait-effects` and `--follow` must fit the kind of the action.
- **S2** The flag `--explain` is refused with the code `cli.explain_unavailable`; the `explain` command answers the same question.
- **S3** Flags, positional arguments, `--input` and standard input become one input value.
- **S4** A subscription is followed; any other action is invoked.
- **S5** The changes are printed as lines of data until the head or the end of the stream.
- **S6** The command id is `--command-id` or a new id. `--trace` adds a trace id and `--async` asks for a receipt. A deprecation notice in the headers prints as a note.
- **S7** An error answer ends the command with the error of the wire.
- **S8** Only an accepted asynchronous command carries a receipt.
- **S9** The receipt is read until it is completed or failed, then the request is sent again with the same command id.
- **S10** The replayed answer is checked like the first one.
- **S11** A receipt prints "command <id> <status>" in text; a value prints in the chosen output format; under `--output json` an empty answer prints null.
- **S12** `--wait-effects` waits for the effects of the command after the value is printed.
- **S13** The effects named in the answer are watched until each is settled.
- **S14** The exit code is 0.

<!-- src: packages/cli/src/routes/run-action.ts:1-111, packages/cli/src/routes/resend-of.ts:1-18, packages/cli/src/routes/trace-header.ts:1-11, packages/cli/src/routes/deprecation-warning.ts:1-12 -->

## Settings and limits

- `--wait` takes an optional number of seconds; without a number the wait has no limit.
- `--wait-effects` takes an optional number of seconds.

<!-- src: packages/cli/src/routes/run-action.ts:1-111, packages/cli/src/routes/resend-of.ts:1-18, packages/cli/src/routes/trace-header.ts:1-11, packages/cli/src/routes/deprecation-warning.ts:1-12 -->

## Where to go next

- [Check the flags of a call](check-the-flags-of-a-call.md): the flags that must fit the action.
- [Assemble the input of a call](assemble-the-input-of-a-call.md): how the input is built.
- [Follow a subscription](follow-a-subscription.md): for a subscription.
- [Wait for a receipt](wait-for-a-receipt.md): with `--wait`.
- [Wait for effects](wait-for-effects.md): with `--wait-effects`.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
