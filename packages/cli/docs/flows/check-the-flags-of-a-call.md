# Check the flags of a call

<!-- page: template=flow-page/1 head=a1eff492 -->

The command call refuses flag combinations that do not fit the kind of the action, before anything is sent.

<!-- src: packages/cli/src/routes/run-action.ts:1-111 -->

Reached from: [CLI flows](README.md), [@keelwerk/cli](../../README.md), [Call an action](call-an-action.md).

## Diagram

```mermaid
flowchart TD
  START(["The call command starts"])
  S1{"Subscription without send flags?"}
  S2{"Follow only on a subscription?"}
  S3{"Wait-effects with async has wait?"}
  E1(["E1: usage error exit 2"])
  E2(["E2: usage error exit 2"])
  E3(["E3: usage error exit 2"])
  E4(["E4: continues"])
  START --> S1
  S1 -->|"no"| E1
  S1 -->|"yes"| S2
  S2 -->|"no"| E2
  S2 -->|"yes"| S3
  S3 -->|"no"| E3
  S3 -->|"yes"| E4
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1,E2,E3 err
  class E4 neutral
```

## Endings

| End | Result        | When                                                                   | The caller receives                                        | Proved by                                                                                                                                                             |
| --- | ------------- | ---------------------------------------------------------------------- | ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `usage error` | A subscription is called with `--async`, `--wait` or `--wait-effects`. | Exit 2 and the flag that does not apply.                   | [follow.test.ts](../../test/follow.test.ts): "--follow on anything but a subscription, and --async, --wait or --wait-effects on a subscription, are usage errors (2)" |
| E2  | `usage error` | `--follow` is given for an action that is not a subscription.          | Exit 2.                                                    | [follow.test.ts](../../test/follow.test.ts): "--follow on anything but a subscription, and --async, --wait or --wait-effects on a subscription, are usage errors (2)" |
| E3  | `usage error` | `--async` and `--wait-effects` are given without `--wait`.             | Exit 2 and a message that names `--wait`; nothing is sent. | [call-answers-without-envelope.test.ts](../../test/call-answers-without-envelope.test.ts): "is a usage error that names --wait, and nothing is sent"                  |
| E4  | `continues`   | The flags fit the action.                                              | The call goes on.                                          | [failures.test.ts](../../test/failures.test.ts): "--wait and --wait-effects are accepted; an answer that lists no effects waits for nothing"                          |

<!-- src: packages/cli/src/routes/run-action.ts:1-111, packages/cli/test/follow.test.ts:1-293, packages/cli/test/call-answers-without-envelope.test.ts:1-53, packages/cli/test/failures.test.ts:1-180 -->

## Steps

- **S1** A subscription takes none of `--async`, `--wait` and `--wait-effects`.
- **S2** The flag `--follow` applies to subscriptions only.
- **S3** An accepted command has no effects to wait on until its result is known, so `--async --wait-effects` needs `--wait`.

<!-- src: packages/cli/src/routes/run-action.ts:1-111 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/cli/src/routes/run-action.ts:1-111 -->

## Where to go next

- [Call an action](call-an-action.md): the whole command.
- [CLI flows](README.md): every flow of this package.
- [@keelwerk/cli](../../README.md): what the package adds and how to use it.
