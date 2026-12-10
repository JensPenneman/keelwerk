# Wait for effects

<!-- page: template=flow-page/1 head=a1eff492 -->

The command call watches the effects of a committed command until each is settled; the value is already printed.

<!-- src: packages/cli/src/routes/wait-effects.ts:1-137 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Call an action](call-an-action.md).

## Diagram

```mermaid
flowchart TD
  START(["A call has --wait-effects"])
  S1{"Answer lists effects?"}
  S2["Watch the effects"]
  S3{"Watch ends without error?"}
  S4{"Interrupted?"}
  S5["Print one note per effect"]
  S6{"Every effect known?"}
  S7{"Every effect settled in time?"}
  S8{"No effect failed?"}
  S9{"Failed effect carries an error?"}
  E1(["E1: ok exit 0"])
  E2(["E2: cli.wait_failed exit 10"])
  E3(["E3: interrupted exit 130"])
  E4(["E4: cli.effect_not_found exit 6"])
  E5(["E5: cli.wait_timeout exit 10"])
  E6(["E6: ok exit 0"])
  E7(["E7: cli.effect_failed exit 1"])
  E8(["E8: passed through"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 --> S3
  S3 -->|"no"| S4
  S3 -->|"yes"| S5
  S4 -->|"no"| E2
  S4 -->|"yes"| E3
  S5 --> S6
  S6 -->|"no"| E4
  S6 -->|"yes"| S7
  S7 -->|"no"| E5
  S7 -->|"yes"| S8
  S8 -->|"no"| S9
  S8 -->|"yes"| E6
  S9 -->|"no"| E7
  S9 -->|"yes"| E8
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E6 ok
  class E2,E3,E4,E5,E7,E8 err
```

## Endings

| End | Result                 | When                                                | The caller receives                                               | Proved by                                                                                                                                                                  |
| --- | ---------------------- | --------------------------------------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`                   | The answer lists no effects.                        | Exit 0 and no wait.                                               | [wait-effects.test.ts](../../test/wait-effects.test.ts): "an answer that lists no effects waits for nothing"                                                               |
| E2  | `cli.wait_failed`      | The watch fails after the commit.                   | Exit 10 (unavailable); the command id is named on standard error. | [wait-effects.test.ts](../../test/wait-effects.test.ts): "a watch that fails with core.timeout after the commit is cli.wait_failed, with the command id on standard error" |
| E3  | `interrupted`          | The caller interrupts during the watch.             | Exit 130.                                                         | none                                                                                                                                                                       |
| E4  | `cli.effect_not_found` | An effect is unknown to the caller.                 | Exit 6 (not found) with the command id.                           | [wait-effects.test.ts](../../test/wait-effects.test.ts): "an effect the watch does not know is cli.effect_not_found (6)"                                                   |
| E5  | `cli.wait_timeout`     | The effects do not settle within the time given.    | Exit 10 (unavailable) with the command id.                        | [wait-effects.test.ts](../../test/wait-effects.test.ts): "past the limit the status is noted and the command ends with cli.wait_timeout (10)"                              |
| E6  | `ok`                   | Every effect is settled and none failed.            | Exit 0.                                                           | [wait-effects.test.ts](../../test/wait-effects.test.ts): "returns once the effect settled: one note per status, standard output keeps only the value"                      |
| E7  | `cli.effect_failed`    | An effect failed or was abandoned without an error. | Exit 1 (internal).                                                | [wait-effects.test.ts](../../test/wait-effects.test.ts): "an abandoned effect without an error is cli.effect_failed (1)"                                                   |
| E8  | `passed through`       | An effect failed or was abandoned with an error.    | The exit code of that error kind, with the command id.            | [wait-effects.test.ts](../../test/wait-effects.test.ts): "a failed effect ends the command with its own kind and code"                                                     |

<!-- src: packages/cli/src/routes/wait-effects.ts:1-137, packages/cli/test/wait-effects.test.ts:1-256 -->

## Steps

- **S1** An answer without effects waits for nothing.
- **S2** The effect ids are watched through the subscription `core.effectStatusWatch`, in chunks, with the time limit of `--wait-effects` when given.
- **S3** The watch is the subscription of the effect ids.
- **S4** An interrupt is handed on. Any other failure of the watch after the commit is `cli.wait_failed`; the command id is named on standard error.
- **S5** Each status is printed as the note "effect <id> <type> <status>"; standard output keeps only the value.
- **S6** An effect the watch does not know to this caller is missing.
- **S7** Time left after the watch counts against `--wait-effects`.
- **S8** An effect that failed or was abandoned ends the command.
- **S9** With an error the command ends with that error; without one with `cli.effect_failed`.

<!-- src: packages/cli/src/routes/wait-effects.ts:1-137 -->

## Settings and limits

- `--wait-effects` takes an optional number of seconds; without a number the wait has no time limit.

<!-- src: packages/cli/src/routes/wait-effects.ts:1-137 -->

## Where to go next

- [Call an action](call-an-action.md): the whole command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
