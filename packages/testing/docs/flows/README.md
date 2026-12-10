# @keelwerk/testing flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/testing](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

```mermaid
flowchart LR
  F1[["Start a test runtime"]]
  F2[["Create a local client"]]
  F3[["Call an action in a test"]]
  F4[["Run an action in memory"]]
  F5[["Dump a database"]]
  F6[["Check a recorded command"]]
  X1[["Life of an action call"]]
  F7[["Run the adapter conformance suites"]]
  F8[["Run the transport conformance suites"]]
  F9[["Decode an answer"]]
  F10[["Drive a command with answers"]]
  F11[["Drive a command to a failure"]]
  F12[["Expect a call to be allowed"]]
  F13[["Expect a call to be denied"]]
  F14[["Start a PostgreSQL container"]]
  F15[["Stop a PostgreSQL container"]]
  F16[["Restart a PostgreSQL server"]]
  F17[["Guard client connections"]]
  F18[["Declare deadlocks"]]
  F19[["Settle reactions"]]
  F1 --> F2
  F2 --> F3
  F3 --> X1
  F4 --> F1
  F8 --> F9
  F10 --> F11
  F14 --> F15
  F14 --> F16
  F17 --> F18
  F15 --> F18
  click F1 href "start-a-test-runtime.md"
  click F2 href "create-a-local-client.md"
  click F3 href "call-an-action-in-a-test.md"
  click F4 href "run-an-action-in-memory.md"
  click F5 href "dump-a-database.md"
  click F6 href "check-a-recorded-command.md"
  click F7 href "run-the-adapter-conformance-suites.md"
  click F8 href "run-the-transport-conformance-suites.md"
  click F9 href "decode-an-answer.md"
  click F10 href "drive-a-command-with-answers.md"
  click F11 href "drive-a-command-to-a-failure.md"
  click F12 href "expect-a-call-allowed.md"
  click F13 href "expect-a-call-denied.md"
  click F14 href "start-a-postgresql-container.md"
  click F15 href "stop-a-postgresql-container.md"
  click F16 href "restart-a-postgresql-server.md"
  click F17 href "guard-client-connections.md"
  click F18 href "declare-deadlocks.md"
  click F19 href "settle-reactions.md"
  click X1 href "../../../../docs/concepts/life-of-an-action-call.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13,F14,F15,F16,F17,F18,F19 link
  class X1 outside
```

Links in the map: [Run the adapter conformance suites](run-the-adapter-conformance-suites.md), [Run the transport conformance suites](run-the-transport-conformance-suites.md), [Decode an answer](decode-an-answer.md), [Drive a command with answers](drive-a-command-with-answers.md), [Drive a command to a failure](drive-a-command-to-a-failure.md), [Expect a call to be allowed](expect-a-call-allowed.md), [Expect a call to be denied](expect-a-call-denied.md), [Start a PostgreSQL container](start-a-postgresql-container.md), [Stop a PostgreSQL container](stop-a-postgresql-container.md), [Restart a PostgreSQL server](restart-a-postgresql-server.md), [Guard client connections](guard-client-connections.md), [Declare deadlocks](declare-deadlocks.md), [Settle reactions](settle-reactions.md), [Start a test runtime](start-a-test-runtime.md), [Create a local client](create-a-local-client.md), [Call an action in a test](call-an-action-in-a-test.md), [Run an action in memory](run-an-action-in-memory.md), [Dump a database](dump-a-database.md), [Check a recorded command](check-a-recorded-command.md), [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Flows

<!-- table:flows package=testing (written by pnpm docs:tables) -->

| Flow                                                                            | Starts when                                    | Endings                     |
| ------------------------------------------------------------------------------- | ---------------------------------------------- | --------------------------- |
| [Start a test runtime](start-a-test-runtime.md)                                 | A test calls startTestRuntime                  | 8: 1 ok, 1 refused, 6 other |
| [Create a local client](create-a-local-client.md)                               | A test calls createLocalClient                 | 2: 1 ok, 1 refused          |
| [Call an action in a test](call-an-action-in-a-test.md)                         | A test calls client.invoke or client.attempt   | 3: 1 ok, 1 refused, 1 other |
| [Run an action in memory](run-an-action-in-memory.md)                           | A test calls runInMemory                       | 3: 1 ok, 2 other            |
| [Dump a database](dump-a-database.md)                                           | A test calls dumpDatabase                      | 2: 1 ok, 1 other            |
| [Check a recorded command](check-a-recorded-command.md)                         | A test calls expectReproduces                  | 2: 1 ok, 1 other            |
| [Find a tenant address](find-a-tenant-address.md)                               | A check calls tenantAddress                    | 2: 1 ok, 1 other            |
| [Find plaintext in a dump](find-plaintext-in-a-dump.md)                         | A test calls findPlaintext                     | 2: 2 ok                     |
| [Resolve a test secret](resolve-a-test-secret.md)                               | The runtime resolves a secret                  | 2: 2 ok                     |
| [Create a durable PGlite adapter](create-a-durable-pglite-adapter.md)           | A test calls durablePgliteFactory create       | 2: 1 ok, 1 refused          |
| [Drive a command with answers](drive-a-command-with-answers.md)                 | A test calls drive and then returns            | 8: 1 ok, 7 other            |
| [Drive a command to a failure](drive-a-command-to-a-failure.md)                 | A test calls drive and then throws             | 4: 1 ok, 3 other            |
| [Expect a call to be allowed](expect-a-call-allowed.md)                         | A test calls expectAllowed with a call         | 4: 2 ok, 2 other            |
| [Expect a call to be denied](expect-a-call-denied.md)                           | A test calls expectDenied with a call          | 5: 1 ok, 4 other            |
| [Settle reactions](settle-reactions.md)                                         | A test calls settleReactions                   | 3: 1 ok, 2 other            |
| [Start a PostgreSQL container](start-a-postgresql-container.md)                 | A test calls startPostgres                     | 4: 1 ok, 3 other            |
| [Stop a PostgreSQL container](stop-a-postgresql-container.md)                   | A test calls stop on the container             | 5: 1 ok, 4 other            |
| [Restart a PostgreSQL server](restart-a-postgresql-server.md)                   | A test calls stopServer and startServer        | 4: 1 ok, 3 other            |
| [Guard client connections](guard-client-connections.md)                         | A setup file calls guardClientConnections      | 4: 1 ok, 3 other            |
| [Declare deadlocks](declare-deadlocks.md)                                       | A test case calls declareDeadlocks             | 2: 1 ok, 1 other            |
| [Run the adapter conformance suites](run-the-adapter-conformance-suites.md)     | A test file calls describeAdapterConformance   | 8: 1 ok, 7 other            |
| [Run the transport conformance suites](run-the-transport-conformance-suites.md) | A test file calls describeTransportConformance | 2: 1 ok, 1 other            |
| [Decode an answer](decode-an-answer.md)                                         | A codec calls decodeAnswer                     | 5: 2 ok, 3 other            |
| [Send a call to a transport](send-a-call-to-a-transport.md)                     | A case calls sendCall                          | 2: 1 ok, 1 other            |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

None.

Flows of other packages that this package hands over to:

- [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md), Core
