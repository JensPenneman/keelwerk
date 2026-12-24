# CLI flows

<!-- page: template=flows-map/1 head=a1eff492 -->

Every flow of [@keelwerk/cli](../../README.md), from what starts it to each way it ends. An arrow means that the flow at its start hands over to the flow at its end; click a flow to open it.

## Map

The map shows the flows that hand over to other flows: the commands `call`, `login`, `explain` and `new` with their part pages. The table below lists every flow.

```mermaid
flowchart LR
  F1[["Create a part"]]
  F2[["Prepare a scaffold request"]]
  F3[["Plan and write the files of a part"]]
  F4[["Call an action"]]
  F5[["Check the flags of a call"]]
  F6[["Assemble the input of a call"]]
  F7[["Follow a subscription"]]
  F8[["Wait for a receipt"]]
  F9[["Wait for effects"]]
  F10[["Sign in"]]
  F11[["Sign in with a login action"]]
  F12[["Sign in with a pasted token"]]
  F13[["Explain a decision"]]
  F14[["Check a redecide request"]]
  F15[["Check an explain request"]]
  F1 --> F2
  F1 --> F3
  F2 --> F1
  F2 --> F3
  F3 --> F1
  F4 --> F5
  F4 --> F6
  F4 --> F7
  F4 --> F8
  F4 --> F9
  F5 --> F4
  F6 --> F4
  F7 --> F4
  F8 --> F4
  F9 --> F4
  F10 --> F11
  F10 --> F12
  F11 --> F10
  F12 --> F10
  F13 --> F14
  F13 --> F15
  F14 --> F13
  F15 --> F13
  click F1 href "create-a-part.md"
  click F2 href "prepare-a-scaffold-request.md"
  click F3 href "plan-and-write-the-files-of-a-part.md"
  click F4 href "call-an-action.md"
  click F5 href "check-the-flags-of-a-call.md"
  click F6 href "assemble-the-input-of-a-call.md"
  click F7 href "follow-a-subscription.md"
  click F8 href "wait-for-a-receipt.md"
  click F9 href "wait-for-effects.md"
  click F10 href "sign-in.md"
  click F11 href "sign-in-with-a-login-action.md"
  click F12 href "sign-in-with-a-pasted-token.md"
  click F13 href "explain-a-decision.md"
  click F14 href "check-a-redecide-request.md"
  click F15 href "check-an-explain-request.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13,F14,F15 link
```

Links in the map: [Create a part](create-a-part.md), [Prepare a scaffold request](prepare-a-scaffold-request.md), [Plan and write the files of a part](plan-and-write-the-files-of-a-part.md), [Call an action](call-an-action.md), [Check the flags of a call](check-the-flags-of-a-call.md), [Assemble the input of a call](assemble-the-input-of-a-call.md), [Follow a subscription](follow-a-subscription.md), [Wait for a receipt](wait-for-a-receipt.md), [Wait for effects](wait-for-effects.md), [Sign in](sign-in.md), [Sign in with a login action](sign-in-with-a-login-action.md), [Sign in with a pasted token](sign-in-with-a-pasted-token.md), [Explain a decision](explain-a-decision.md), [Check a redecide request](check-a-redecide-request.md), [Check an explain request](check-an-explain-request.md).

## Maps of the other flows

The map above holds at most 15 flows. These maps show the other groups; the table lists every flow.

### Migrations and profiles

The deployment commands that open the deployment, and the commands that store and read profiles.

```mermaid
flowchart LR
  F1[["Show the migration plan"]]
  F2[["Write the next migration file"]]
  F3[["Check migrations against snapshots"]]
  F4[["Apply migrations"]]
  F5[["Show migration status"]]
  F6[["Verify ledger anchors"]]
  F7[["Open the deployment"]]
  F8[["Add a profile"]]
  F9[["Show a profile"]]
  F10[["Use a profile"]]
  F11[["Remove a profile"]]
  F12[["List profiles"]]
  F13[["Sign in"]]
  F1 --> F2
  F2 --> F1
  F2 --> F3
  F3 --> F2
  F4 --> F7
  F4 --> F5
  F5 --> F4
  F5 --> F7
  F6 --> F7
  F7 --> F4
  F7 --> F5
  F7 --> F6
  F8 --> F10
  F8 --> F13
  F9 --> F10
  F10 --> F8
  F11 --> F8
  F12 --> F8
  F12 --> F9
  click F1 href "show-the-migration-plan.md"
  click F2 href "write-the-next-migration-file.md"
  click F3 href "check-migrations-against-snapshots.md"
  click F4 href "apply-migrations.md"
  click F5 href "show-migration-status.md"
  click F6 href "verify-ledger-anchors.md"
  click F7 href "open-the-deployment.md"
  click F8 href "add-a-profile.md"
  click F9 href "show-a-profile.md"
  click F10 href "use-a-profile.md"
  click F11 href "remove-a-profile.md"
  click F12 href "list-profiles.md"
  click F13 href "sign-in.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13 link
```

Links in the map: [Show the migration plan](show-the-migration-plan.md), [Write the next migration file](write-the-next-migration-file.md), [Check migrations against snapshots](check-migrations-against-snapshots.md), [Apply migrations](apply-migrations.md), [Show migration status](show-migration-status.md), [Verify ledger anchors](verify-ledger-anchors.md), [Open the deployment](open-the-deployment.md), [Add a profile](add-a-profile.md), [Show a profile](show-a-profile.md), [Use a profile](use-a-profile.md), [Remove a profile](remove-a-profile.md), [List profiles](list-profiles.md), [Sign in](sign-in.md).

### Backends, tenants and surfaces

The operator commands and the commands for API versions. A command that names a backend looks its id up first.

```mermaid
flowchart LR
  F1[["Create a backend"]]
  F2[["List backends"]]
  F3[["Manage operator tokens"]]
  F4[["Create a tenant"]]
  F5[["Enter a tenant"]]
  F6[["List tenants"]]
  F7[["Look up a backend id"]]
  F8[["Compare API surfaces"]]
  F9[["Cut an API version"]]
  F10[["Retire an API version"]]
  F11[["Show API usage"]]
  F12[["Build the project"]]
  F13[["Generate artefacts"]]
  F1 --> F4
  F1 --> F2
  F2 --> F1
  F3 --> F1
  F4 --> F5
  F4 --> F6
  F5 --> F6
  F6 --> F4
  F6 --> F7
  F8 --> F9
  F8 --> F12
  F9 --> F8
  F9 --> F13
  F10 --> F11
  F11 --> F10
  click F1 href "create-a-backend.md"
  click F2 href "list-backends.md"
  click F3 href "manage-operator-tokens.md"
  click F4 href "create-a-tenant.md"
  click F5 href "enter-a-tenant.md"
  click F6 href "list-tenants.md"
  click F7 href "look-up-a-backend-id.md"
  click F8 href "compare-api-surfaces.md"
  click F9 href "cut-an-api-version.md"
  click F10 href "retire-an-api-version.md"
  click F11 href "show-api-usage.md"
  click F12 href "build-the-project.md"
  click F13 href "generate-artefacts.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13 link
```

Links in the map: [Create a backend](create-a-backend.md), [List backends](list-backends.md), [Manage operator tokens](manage-operator-tokens.md), [Create a tenant](create-a-tenant.md), [Enter a tenant](enter-a-tenant.md), [List tenants](list-tenants.md), [Look up a backend id](look-up-a-backend-id.md), [Compare API surfaces](compare-api-surfaces.md), [Cut an API version](cut-an-api-version.md), [Retire an API version](retire-an-api-version.md), [Show API usage](show-api-usage.md), [Build the project](build-the-project.md), [Generate artefacts](generate-artefacts.md).

### Queues

The operator commands that inspect, pause and resume the queues of the deployment, and replay or discard its dead letters.

```mermaid
flowchart LR
  F1[["Pause a queue"]]
  F2[["Resume a queue"]]
  F3[["Inspect the queues"]]
  F4[["Replay a dead letter"]]
  F5[["Discard a dead letter"]]
  click F1 href "pause-a-queue.md"
  click F2 href "resume-a-queue.md"
  click F3 href "inspect-the-queues.md"
  click F4 href "replay-a-dead-letter.md"
  click F5 href "discard-a-dead-letter.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5 link
```

Links in the map: [Pause a queue](pause-a-queue.md), [Resume a queue](resume-a-queue.md), [Inspect the queues](inspect-the-queues.md), [Replay a dead letter](replay-a-dead-letter.md), [Discard a dead letter](discard-a-dead-letter.md).

### Consumers

The operator commands that list the consumers and their parked streams, and unpark a stream.

```mermaid
flowchart LR
  F1[["List consumers"]]
  F2[["Unpark a stream"]]
  click F1 href "list-consumers.md"
  click F2 href "unpark-a-stream.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2 link
```

Links in the map: [List consumers](list-consumers.md), [Unpark a stream](unpark-a-stream.md).

### Connections and processes

How a command finds its connection, loads the surface and sends a request, and how a process starts.

```mermaid
flowchart LR
  F1[["Run the command line"]]
  F2[["Resolve the profile"]]
  F3[["Open a connection"]]
  F4[["Open the project connection"]]
  F5[["Look up a backend id"]]
  F6[["Load the surface"]]
  F7[["Retry an unreachable request"]]
  F8[["Send a request over a link"]]
  F9[["Call an action"]]
  F10[["Start the server"]]
  F11[["Run the project in development"]]
  F12[["Boot an app"]]
  F13[["Check the project"]]
  F14[["Run the layout pass"]]
  F1 --> F2
  F1 --> F3
  F1 --> F6
  F1 --> F9
  F2 --> F3
  F3 --> F4
  F3 --> F5
  F3 --> F8
  F3 --> F6
  F4 --> F3
  F4 --> F11
  F5 --> F3
  F6 --> F7
  F6 --> F8
  F6 --> F9
  F7 --> F8
  F7 --> F9
  F8 --> F7
  F8 --> F3
  F8 --> F9
  F10 --> F11
  F10 --> F12
  F11 --> F12
  F12 --> F10
  F12 --> F11
  F13 --> F14
  F14 --> F13
  click F1 href "run-the-command-line.md"
  click F2 href "resolve-the-profile.md"
  click F3 href "open-a-connection.md"
  click F4 href "open-the-project-connection.md"
  click F5 href "look-up-a-backend-id.md"
  click F6 href "load-the-surface.md"
  click F7 href "retry-an-unreachable-request.md"
  click F8 href "send-a-request-over-a-link.md"
  click F9 href "call-an-action.md"
  click F10 href "start-the-server.md"
  click F11 href "run-the-project-in-development.md"
  click F12 href "boot-an-app.md"
  click F13 href "check-the-project.md"
  click F14 href "run-the-layout-pass.md"
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  classDef outside fill:#ffffff,stroke:#555555,stroke-dasharray:4 3,color:#000000
  class F1,F2,F3,F4,F5,F6,F7,F8,F9,F10,F11,F12,F13,F14 link
```

Links in the map: [Run the command line](run-the-command-line.md), [Resolve the profile](resolve-the-profile.md), [Open a connection](open-a-connection.md), [Open the project connection](open-the-project-connection.md), [Look up a backend id](look-up-a-backend-id.md), [Load the surface](load-the-surface.md), [Retry an unreachable request](retry-an-unreachable-request.md), [Send a request over a link](send-a-request-over-a-link.md), [Call an action](call-an-action.md), [Start the server](start-the-server.md), [Run the project in development](run-the-project-in-development.md), [Boot an app](boot-an-app.md), [Check the project](check-the-project.md), [Run the layout pass](run-the-layout-pass.md).

## Flows

<!-- table:flows package=cli (written by pnpm docs:tables) -->

| Flow                                                                        | Starts when                           | Endings                     |
| --------------------------------------------------------------------------- | ------------------------------------- | --------------------------- |
| [Show the migration plan](show-the-migration-plan.md)                       | A developer runs db plan              | 3: 2 ok, 1 other            |
| [Write the next migration file](write-the-next-migration-file.md)           | A developer runs db generate          | 4: 2 ok, 2 other            |
| [Check migrations against snapshots](check-migrations-against-snapshots.md) | A developer runs db check             | 3: 2 ok, 1 other            |
| [Open the deployment](open-the-deployment.md)                               | A deployment command starts           | 8: 5 refused, 3 other       |
| [Apply migrations](apply-migrations.md)                                     | A developer runs db apply             | 4: 2 ok, 1 refused, 1 other |
| [Show migration status](show-migration-status.md)                           | A developer runs db status            | 2: 2 ok                     |
| [Verify ledger anchors](verify-ledger-anchors.md)                           | A developer runs db verify            | 2: 1 ok, 1 other            |
| [Generate artefacts](generate-artefacts.md)                                 | A developer runs generate             | 5: 2 ok, 3 other            |
| [Build the project](build-the-project.md)                                   | A developer runs build                | 2: 1 ok, 1 other            |
| [Run the project in development](run-the-project-in-development.md)         | A developer runs dev                  | 2: 1 ok, 1 other            |
| [Check the project](check-the-project.md)                                   | A developer runs doctor               | 3: 1 ok, 2 other            |
| [Create a project](create-a-project.md)                                     | A developer runs init                 | 6: 2 ok, 4 other            |
| [Create a part](create-a-part.md)                                           | A developer runs new                  | 1: 1 ok                     |
| [Prepare a scaffold request](prepare-a-scaffold-request.md)                 | The new command starts                | 8: 8 other                  |
| [Plan and write the files of a part](plan-and-write-the-files-of-a-part.md) | A scaffold request is ready           | 4: 2 ok, 2 other            |
| [Print a completion script](print-a-completion-script.md)                   | A developer runs completion           | 2: 1 ok, 1 other            |
| [Call an action](call-an-action.md)                                         | A caller runs call with a reference   | 4: 2 ok, 1 refused, 1 other |
| [Check the flags of a call](check-the-flags-of-a-call.md)                   | The call command starts               | 4: 4 other                  |
| [Assemble the input of a call](assemble-the-input-of-a-call.md)             | The call command has its flags        | 4: 4 other                  |
| [Follow a subscription](follow-a-subscription.md)                           | A subscription action is called       | 3: 2 ok, 1 other            |
| [Wait for a receipt](wait-for-a-receipt.md)                                 | A call has --wait and a receipt       | 6: 1 ok, 3 refused, 2 other |
| [Wait for effects](wait-for-effects.md)                                     | A call has --wait-effects             | 8: 2 ok, 4 refused, 2 other |
| [Run the command line](run-the-command-line.md)                             | A person runs the keelwerk binary     | 4: 2 ok, 2 other            |
| [Sign in](sign-in.md)                                                       | A person runs login                   | 2: 1 ok, 1 other            |
| [Sign in with a login action](sign-in-with-a-login-action.md)               | The login command has no --token      | 7: 1 ok, 1 refused, 5 other |
| [Sign in with a pasted token](sign-in-with-a-pasted-token.md)               | The login command has --token         | 2: 1 ok, 1 other            |
| [Sign out](sign-out.md)                                                     | A person runs logout                  | 3: 2 ok, 1 other            |
| [Add a profile](add-a-profile.md)                                           | A person runs profile add             | 5: 2 ok, 3 other            |
| [Show a profile](show-a-profile.md)                                         | A person runs profile show            | 3: 1 ok, 2 other            |
| [Use a profile](use-a-profile.md)                                           | A person runs profile use             | 2: 1 ok, 1 other            |
| [Remove a profile](remove-a-profile.md)                                     | A person runs profile remove          | 3: 2 ok, 1 other            |
| [Start the server](start-the-server.md)                                     | An operator runs start                | 4: 1 ok, 1 refused, 2 other |
| [Manage operator tokens](manage-operator-tokens.md)                         | An operator runs operator token       | 2: 1 ok, 1 other            |
| [Create a backend](create-a-backend.md)                                     | An operator runs backend create       | 3: 1 ok, 2 other            |
| [List backends](list-backends.md)                                           | An operator runs backend list         | 2: 1 ok, 1 other            |
| [Create a tenant](create-a-tenant.md)                                       | An operator runs tenant create        | 4: 1 ok, 3 other            |
| [Enter a tenant](enter-a-tenant.md)                                         | An operator runs tenant enter         | 5: 1 ok, 4 other            |
| [List tenants](list-tenants.md)                                             | An operator runs tenant list          | 3: 1 ok, 2 other            |
| [Compare API surfaces](compare-api-surfaces.md)                             | A developer runs surface diff         | 4: 1 ok, 3 other            |
| [Cut an API version](cut-an-api-version.md)                                 | A developer runs surface version new  | 5: 1 ok, 4 other            |
| [Retire an API version](retire-an-api-version.md)                           | An operator runs surface retire       | 3: 1 ok, 2 other            |
| [Show API usage](show-api-usage.md)                                         | An operator runs surface usage        | 2: 1 ok, 1 other            |
| [Pause a queue](pause-a-queue.md)                                           | An operator runs jobs pause           | 4: 1 ok, 3 other            |
| [Resume a queue](resume-a-queue.md)                                         | An operator runs jobs resume          | 3: 1 ok, 2 other            |
| [Replay a dead letter](replay-a-dead-letter.md)                             | An operator runs jobs replay          | 3: 1 ok, 2 other            |
| [Discard a dead letter](discard-a-dead-letter.md)                           | An operator runs jobs discard         | 3: 1 ok, 2 other            |
| [List consumers](list-consumers.md)                                         | An operator runs consumers list       | 3: 1 ok, 2 other            |
| [Unpark a stream](unpark-a-stream.md)                                       | An operator runs consumers unpark     | 4: 1 ok, 3 other            |
| [Inspect the queues](inspect-the-queues.md)                                 | An operator inspects the queues       | 5: 2 ok, 3 other            |
| [Explain a decision](explain-a-decision.md)                                 | A developer runs explain              | 2: 1 ok, 1 other            |
| [Check a redecide request](check-a-redecide-request.md)                     | The explain command has --redecide    | 4: 4 other                  |
| [Check an explain request](check-an-explain-request.md)                     | The explain command has no --redecide | 6: 6 other                  |
| [Introspect an app](introspect-an-app.md)                                   | A developer runs introspect           | 3: 1 ok, 2 other            |
| [List profiles](list-profiles.md)                                           | A person runs profile list            | 2: 1 ok, 1 other            |
| [Resolve the profile](resolve-the-profile.md)                               | A command needs a connection          | 8: 5 ok, 3 other            |
| [Open a connection](open-a-connection.md)                                   | A command needs a link                | 7: 4 ok, 3 other            |
| [Open the project connection](open-the-project-connection.md)               | A command runs in a project           | 7: 2 ok, 1 refused, 4 other |
| [Look up a backend id](look-up-a-backend-id.md)                             | A command has a backend reference     | 4: 2 ok, 2 other            |
| [Load the surface](load-the-surface.md)                                     | A command needs the surface           | 5: 4 ok, 1 other            |
| [Retry an unreachable request](retry-an-unreachable-request.md)             | A request is sent                     | 4: 1 ok, 1 refused, 2 other |
| [Send a request over a link](send-a-request-over-a-link.md)                 | A command sends an invoke request     | 5: 1 ok, 3 refused, 1 other |
| [Run the layout pass](run-the-layout-pass.md)                               | Doctor runs the layout pass           | 2: 2 ok                     |
| [Boot an app](boot-an-app.md)                                               | A process starts a deployment         | 2: 1 ok, 1 other            |

<!-- table:end -->

## Outside this package

Flows of other packages that hand over to this package:

None.

Flows of other packages that this package hands over to:

- [Pause a queue](../../../../docs/concepts/pause-a-queue.md), Core
- [Resume a queue](../../../../docs/concepts/resume-a-queue.md), Core
- [Replay a dead letter](../../../../docs/concepts/replay-a-dead-letter.md), Core
- [Discard a dead letter](../../../../docs/concepts/discard-a-dead-letter.md), Core
- [Inspect the queues](../../../../docs/concepts/inspect-the-queues.md), Core
- [List consumers](../../../../docs/concepts/list-consumers.md), Core
- [Unpark a stream](../../../../docs/concepts/unpark-a-stream.md), Core
