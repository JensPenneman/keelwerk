# Wait for a receipt

<!-- page: template=flow-page/1 head=a1eff492 -->

The command call polls the receipt of an accepted command until it is done, then repeats the request to print its value or error.

<!-- src: packages/cli/src/routes/wait-for-receipt.ts:1-75 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Call an action](call-an-action.md).

## Diagram

```mermaid
flowchart TD
  START(["A call has --wait and a receipt"])
  S1{"Answer carries a receipt id?"}
  S2{"Interrupted?"}
  S3{"Receipt read is ok?"}
  S4{"Receipt exists?"}
  S5{"Completed or failed?"}
  S6{"Time left?"}
  E1(["E1: cli.wait_unavailable exit 11"])
  E2(["E2: interrupted exit 130"])
  E3(["E3: passed through"])
  E4(["E4: cli.receipt_not_found exit 6"])
  E5(["E5: ok exit 0"])
  E6(["E6: cli.wait_timeout exit 10"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| S3
  S2 -->|"yes"| E2
  S3 -->|"no"| E3
  S3 -->|"yes"| S4
  S4 -->|"no"| E4
  S4 -->|"yes"| S5
  S5 -->|"no"| S6
  S5 -->|"yes"| E5
  S6 -->|"no"| E6
  S6 -->|"yes"| S2
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E5 ok
  class E1,E2,E3,E4,E6 err
```

## Endings

| End | Result                  | When                                     | The caller receives                                                            | Proved by                                                                                                                                                                                                                                                        |
| --- | ----------------------- | ---------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `cli.wait_unavailable`  | The answer has no receipt id.            | Exit 11 (unsupported); nothing is polled.                                      | [wait.test.ts](../../test/wait.test.ts): "an answer without a receipt id is cli.wait_unavailable (11) and nothing is polled"                                                                                                                                     |
| E2  | `interrupted`           | The caller interrupts.                   | Exit 130.                                                                      | [wait.test.ts](../../test/wait.test.ts): "Ctrl-C ends the wait with 130"                                                                                                                                                                                         |
| E3  | `passed through`        | Reading the receipt fails with an error. | The exit code of the error kind.                                               | none                                                                                                                                                                                                                                                             |
| E4  | `cli.receipt_not_found` | The receipt is not in the answer.        | Exit 6 (not found).                                                            | [wait.test.ts](../../test/wait.test.ts): "a receipt that is not there is cli.receipt_not_found (6)"                                                                                                                                                              |
| E5  | `ok`                    | The receipt is completed or failed.      | The answer of the replayed request; a failed receipt replays its stored error. | [wait.test.ts](../../test/wait.test.ts): "polls the receipt 250 ms apart, doubling, then sends the request again and prints its value"; [wait.test.ts](../../test/wait.test.ts): "a failed receipt replays the stored error and the command exits with its kind" |
| E6  | `cli.wait_timeout`      | The time given to `--wait` ends first.   | Exit 10 (unavailable); the receipt is printed first.                           | [wait.test.ts](../../test/wait.test.ts): "past the limit the receipt is printed and the command ends with cli.wait_timeout (10)"                                                                                                                                 |

<!-- src: packages/cli/src/routes/wait-for-receipt.ts:1-75, packages/cli/test/wait.test.ts:1-170 -->

## Steps

- **S1** Without a receipt id there is nothing to poll.
- **S2** Checked before each read.
- **S3** The receipt is read with `core.commandReceipt.get`; an error of that call is handed on.
- **S4** A receipt that is not in the answer ends the wait.
- **S5** The request is then sent again with the same command id, so the replay answers with the value or the stored error.
- **S6** The first pause is 250 ms and doubles up to 2000 ms; the last pause is cut to the time left. Past the limit the receipt is printed.

<!-- src: packages/cli/src/routes/wait-for-receipt.ts:1-75, packages/cli/src/routes/resend-of.ts:1-18 -->

## Settings and limits

- The first pause is 250 ms; each pause doubles up to 2000 ms.
- `--wait` without a number has no time limit.

<!-- src: packages/cli/src/routes/wait-for-receipt.ts:1-75, packages/cli/src/routes/resend-of.ts:1-18 -->

## Where to go next

- [Call an action](call-an-action.md): the whole command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
