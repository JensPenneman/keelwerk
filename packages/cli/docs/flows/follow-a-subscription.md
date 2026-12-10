# Follow a subscription

<!-- page: template=flow-page/1 head=a1eff492 -->

The command call prints the changes of a subscription as lines of data, until the head or until the stream ends.

<!-- src: packages/cli/src/routes/follow-subscription.ts:1-49 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Call an action](call-an-action.md).

## Diagram

```mermaid
flowchart TD
  START(["A subscription action is called"])
  S1["Open the subscription"]
  S2["Print each frame"]
  S3{"Head reached and no follow?"}
  S4{"Interrupted?"}
  E1(["E1: ok exit 0"])
  E2(["E2: ok exit 0"])
  E3(["E3: interrupted exit 130"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 -->|"no"| S4
  S3 -->|"yes"| E1
  S4 -->|"no"| E2
  S4 -->|"yes"| E3
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2 ok
  class E3 err
```

## Endings

| End | Result        | When                                                | The caller receives                                   | Proved by                                                                                                                          |
| --- | ------------- | --------------------------------------------------- | ----------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `ok`          | The head frame arrives and `--follow` is not given. | Exit 0 and the changes up to the head, one line each. | [follow.test.ts](../../test/follow.test.ts): "stops at head without --follow: the changes up to now are printed as NDJSON, exit 0" |
| E2  | `ok`          | The stream ends.                                    | Exit 0.                                               | [follow.test.ts](../../test/follow.test.ts): "--follow keeps reading past head until the stream ends"                              |
| E3  | `interrupted` | The caller interrupts while the stream is open.     | Exit 130 and no message.                              | [follow.test.ts](../../test/follow.test.ts): "Ctrl-C ends a followed subscription with 130"                                        |

<!-- src: packages/cli/src/routes/follow-subscription.ts:1-49, packages/cli/test/follow.test.ts:1-293 -->

## Steps

- **S1** The generated `watch` action and any call with `--follow` run to the end of the stream; every other subscription stops at the head.
- **S2** A data frame prints one line `{state, item}`. A reset prints a note that the stream restarts at the current state. A gap prints a note with the records missed.
- **S3** The head frame marks the end of the catch-up.
- **S4** When the stream ends and the caller did not interrupt, the command ends.

<!-- src: packages/cli/src/routes/follow-subscription.ts:1-49 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/routes/follow-subscription.ts:1-49 -->

## Where to go next

- [Call an action](call-an-action.md): the whole command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
