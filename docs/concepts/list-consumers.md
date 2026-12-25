# List consumers

<!-- page: template=flow-page/1 head=b418c362 -->

An operator lists the lease row of every consumer and the parked streams of every namespace the process reaches, at most 1000 of each.

<!-- src: packages/core/src/core-module/actions/consumer-list.ts:8-20, packages/core/src/runtime/answer-consumer-list.ts:6-54 -->

Reached from: [Flows](../flows/README.md), [@keelwerk/core](../../packages/core/README.md), [Life of an action call](life-of-an-action-call.md), [List consumers](../../packages/cli/docs/flows/list-consumers.md).

Every call first passes the [common steps of an action call](life-of-an-action-call.md). Their endings are listed there; this page shows the endings that this action's schema, rules and code add.

## Diagram

```mermaid
flowchart TD
  START(["An operator calls core.consumerList"])
  S1[["Life of an action call"]]
  S2{"Rule allows the operator?"}
  S3["Read each namespace in a read-only unit"]
  S4{"Every read answers?"}
  S5["Cut each list at 1000"]
  E1(["E1: core.forbidden 403"])
  E2(["E2: passed through"])
  E3(["E3: ok 200"])
  START --> S1
  S1 --> S2
  S2 -->|"no"| E1
  S2 -->|"yes"| S3
  S3 --> S4
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 --> E3
  click S1 href "life-of-an-action-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E3 ok
  class E1,E2 err
  class S1 link
```

Links in the diagram: [Life of an action call](life-of-an-action-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `core.forbidden` | The caller is not an operator of the deployment, such as a person or an operator of one tenant. | 403. | [consumers-operator.test.ts](../../packages/testing/test/kernel/consumers-operator.test.ts): "a user and a tenant operator are refused for both actions, and the stream stays parked" |
| E2 | `passed through` | The read of a namespace fails. | The store's error, unchanged, and no list. | none |
| E3 | `ok` | Every namespace answered. | 200 with `items` (`namespace`, `consumer`, `leaseOwner`, `leaseExpiresAt`), `parked` (`namespace`, `consumer`, `scopeId`, `streamType`, `streamId`, `from`, `attempts`, `error`, `parkedAt`) and `truncated`. | [consumers-operator.test.ts](../../packages/testing/test/kernel/consumers-operator.test.ts): "core.consumerList lists the lease of the running consumer and the stream it parked, with the error code"; [answer-consumer-list.test.ts](../../packages/core/src/runtime/answer-consumer-list.test.ts): "cuts each list at 1000 and says truncated" |

<!-- src: packages/core/src/core-module/policies/consumer-list/operators.ts:7-15, packages/core/src/runtime/answer-consumer-list.ts:14-54, packages/core/src/core-module/consumer-list-document.ts:1-32, packages/testing/test/kernel/consumers-operator.test.ts:97, packages/testing/test/kernel/consumers-operator.test.ts:82, packages/core/src/runtime/answer-consumer-list.test.ts:115 -->

## Steps

- **S1** The session opens and the call is admitted, as for every action call. The query works at deployment scope.
- **S2** The rule `core.consumerList.operators` allows an operator and nobody else.
- **S3** The runtime answers the query, and the action's own read is never reached. The namespaces are those of the job queries: the app namespaces recorded without a tenant, of the placements this process is connected to and the apps it serves, then the control namespace.
- **S4** Each namespace is read in one read-only unit of namespace scope: the lease rows of every consumer and the first 1001 parked streams.
- **S5** Each row becomes a document: `from` is a decimal string, instants are ISO strings, and `error` is the code of the last error. The store keeps the kind and the code of an error, never its message.
- **S6** Each list is cut at 1000, and `truncated` is true when one was.
- A lease whose `leaseExpiresAt` lies in the past is held by no process.

<!-- src: packages/core/src/core-module/actions/consumer-list.ts:13-20, packages/core/src/core-module/policies/consumer-list/operators.ts:7-15, packages/core/src/runtime/answer-runtime-queries.ts:87-91, packages/core/src/runtime/job-sources-of.ts:10-28, packages/core/src/runtime/queue-sources.ts:14-46, packages/core/src/runtime/answer-consumer-list.ts:14-54, packages/core/src/core-module/consumer-list-document.ts:1-32, packages/cli/src/commands/consumers/list.ts:19 -->

## Settings and limits

- At most `1000` lease rows and `1000` parked streams in one answer.

<!-- src: packages/core/src/runtime/answer-consumer-list.ts:4, packages/core/src/runtime/answer-consumer-list.ts:49-53 -->

## Where to go next

- [Unpark a stream](unpark-a-stream.md): replays one of the listed streams.
- [Inspect the queues](inspect-the-queues.md): the job queries over the same namespaces.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
