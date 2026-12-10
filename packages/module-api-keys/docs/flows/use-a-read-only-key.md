# Use a read-only key

<!-- page: template=flow-page/1 head=a1eff492 -->

A key without the write scope acts as its owner for reads in every module and runs no command, stream ticket included.

<!-- src: packages/module-api-keys/src/policies/read-only-key.ts:6-10, packages/module-api-keys/src/lib/is-read-only-key.ts:6-8, packages/module-api-keys/test/alone.test.ts:51-57, packages/module-api-keys/test/streams.test.ts:126-132 -->

Reached from: [API keys module flows](README.md), [@keelwerk/module-api-keys](../../README.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), [Present a key](present-a-key.md).

Every call first passes the [common steps of an action call](../../../../docs/concepts/life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["A read-only key makes a call"])
  S1[["Common steps of an action call"]]
  S2{"Common steps pass?"}
  S3{"Action is a command?"}
  S4["Rule api-keys.readOnlyKey refuses the command"]
  S5{"Action is a query?"}
  S6{"Stream is server-sent?"}
  E1(["E1: shared"])
  E2(["E2: core.forbidden 403"])
  E3(["E3: ok 200"])
  E4(["E4: ok 200"])
  E5(["E5: upgraded 101"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 -->|"yes"| S4
  S3 -->|"no"| S5
  S4 --> E2
  S5 -->|"yes"| E3
  S5 -->|"no"| S6
  S6 -->|"yes"| E4
  S6 -->|"no"| E5
  click S1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E3,E4,E5 ok
  class E2 err
  class S1 link
```

Links in the diagram: [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Endings

| End | Result           | When                                                                                 | The caller receives                                                                                                               | Proved by                                                                                                                                                                                                                                                 |
| --- | ---------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E1  | `shared`         | Shared endings of every action call: a common step refuses the call first.           | The status and message of that step, as [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md) lists them. | none                                                                                                                                                                                                                                                      |
| E2  | `core.forbidden` | A command with valid input; the rule `api-keys.readOnlyKey` denies it.               | 403 with the message "This API key has the read scope only."                                                                      | [alone.test.ts](../../test/alone.test.ts): "a read-scoped key reads in every module and is denied every command with the rule's reason"; [streams.test.ts](../../test/streams.test.ts): "a read-only key is refused a stream ticket with the rule reason" |
| E3  | `ok`             | A query, such as `api-keys.key.query`.                                               | 200 with the query's output.                                                                                                      | [alone.test.ts](../../test/alone.test.ts): "a read-scoped key reads in every module and is denied every command with the rule's reason"                                                                                                                   |
| E4  | `ok`             | A server-sent stream opens with the key in the `Authorization` header and no ticket. | 200, then the frames `welcome` and `head`.                                                                                        | [streams.test.ts](../../test/streams.test.ts): "a read-only key opens a server-sent stream with its header alone"                                                                                                                                         |
| E5  | `upgraded`       | A WebSocket opens with the key in its upgrade header or the `hello` token.           | 101 Switching Protocols; the socket opens.                                                                                        | [streams.test.ts](../../test/streams.test.ts): "a read-only key opens a socket with its upgrade header, and with the token of its hello"                                                                                                                  |

<!-- src: packages/module-api-keys/src/policies/read-only-key.ts:6-10, packages/module-api-keys/src/lib/is-read-only-key.ts:6-7, packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/authorization/evaluate-gate.ts:48-50, packages/core/src/authorization/evaluate-gate.ts:100-113, packages/core/src/invoker/stages/authorize.ts:33-44, packages/core/src/authorization/rule-covers.ts:16-17, packages/core/src/authorization/forbidden-error.ts:17-25, packages/core/src/http/status-of-error.ts:16-20, packages/module-api-keys/test/alone.test.ts:51-57, packages/module-api-keys/test/streams.test.ts:82-95, packages/module-api-keys/test/streams.test.ts:97-123, packages/module-api-keys/test/streams.test.ts:126-132, packages/transport-http/src/create-dispatcher.ts:75, packages/transport-http/src/dispatch-upgrade.ts:88-90, packages/transport-http/src/request-state.ts:25, packages/transport-http/src/live-socket-endpoint.ts:13-16 -->

## Steps

- **S1** The common steps run in this order: admit, validate, translate, authorize. The input is checked before any rule reads the call.
- **S2** The common steps end the call for bad input, an anonymous caller or a principal no allow rule covers; those are shared endings.
- **S3** The action's kind decides the path: `command`, `query` or `subscription`.
- **S4** The rule `api-keys.readOnlyKey` refuses every command of a key without `write`, such as `live.ticket`. Internal commands such as `api-keys.recordUse` run as the service principal and are not refused.
- **S5** The rule covers only commands, so a query runs as the key's owner and reads what the owner's rules allow.
- **S6** A subscription is not covered. A server-sent stream takes the key in `Authorization`, a WebSocket in the upgrade header or the `token` of `hello`.

<!-- src: packages/core/src/invoker/create-invoker.ts:121-128, packages/core/src/registry/action-entry.ts:18, packages/core/src/authorization/rule-covers.ts:16-17, packages/module-api-keys/src/policies/read-only-key.ts:6-10, packages/module-api-keys/src/lib/is-read-only-key.ts:6-7, packages/module-api-keys/src/actions/record-use.ts:10-13, packages/module-api-keys/src/actions/repin-key.ts:9-15, packages/module-api-keys/src/lib/key-principal.ts:30-48, packages/live/src/tickets/issue-ticket.ts:12-18, packages/module-api-keys/test/streams.test.ts:82-124 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/module-api-keys/src/policies/read-only-key.ts:6-10, packages/module-api-keys/src/lib/is-read-only-key.ts:6-7, packages/module-api-keys/src/lib/has-scope.ts:6-11 -->

## Where to go next

- [Present a key](present-a-key.md): how the key on a request becomes the caller.
- [Create a key](create-a-key.md): where the scopes of a key are chosen.
- [Revoke a key](revoke-a-key.md): another command a read-only key cannot run.
- [API keys module flows](README.md): every flow of this package.
- [@keelwerk/module-api-keys](../../README.md): what the package adds and how to use it.
