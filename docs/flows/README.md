# Flows

<!-- page: template=flows-overview/1 head=a1eff492 -->

Every flow of keelwerk, by package. A node is a package with flow pages; an arrow means that a flow of one package hands over to a flow of the other. Click a package to open its flows map, or start at [Life of an action call](../concepts/life-of-an-action-call.md).

## Map

```mermaid
flowchart LR
  subgraph G_KERNEL["Kernel"]
    LIFE[["Life of an action call"]]
  end
  subgraph G_STORAGE["Storage"]
    DATA[["Data"]]
    ADAPTER_POSTGRES[["PostgreSQL adapter"]]
  end
  subgraph G_RUNTIMESERVICES["Runtime services"]
    EVENTS[["Events"]]
    LIVE[["Live"]]
  end
  subgraph G_TRANSPORTS["Transports"]
    TRANSPORT_GRAPHQL[["GraphQL transport"]]
    TRANSPORT_HTTP[["HTTP transport"]]
    TRANSPORT_ORPC[["oRPC transport"]]
    TRANSPORT_REST[["REST transport"]]
    TRANSPORT_TRPC[["tRPC transport"]]
  end
  subgraph G_MODULES["Modules"]
    MODULE_ACCOUNTS[["Accounts module"]]
    MODULE_API_KEYS[["API keys module"]]
    MODULE_AUDIT[["Audit module"]]
    MODULE_AUTH[["Auth module"]]
    MODULE_MEMBERS[["Members module"]]
  end
  subgraph G_CLIENTSANDTOOLING["Clients and tooling"]
    CLI[["CLI"]]
    CLIENT[["Client"]]
    TESTING[["Testing"]]
  end
  CLI --> LIFE
  EVENTS --> LIFE
  LIFE --> LIVE
  LIFE --> MODULE_ACCOUNTS
  LIFE --> MODULE_API_KEYS
  LIFE --> MODULE_AUDIT
  LIFE --> MODULE_AUTH
  LIFE --> MODULE_MEMBERS
  LIFE --> TRANSPORT_HTTP
  MODULE_ACCOUNTS --> LIFE
  MODULE_API_KEYS --> LIFE
  MODULE_MEMBERS --> LIFE
  TRANSPORT_HTTP --> LIFE
  TRANSPORT_HTTP --> TRANSPORT_GRAPHQL
  TRANSPORT_HTTP --> TRANSPORT_ORPC
  TRANSPORT_HTTP --> TRANSPORT_REST
  TRANSPORT_HTTP --> TRANSPORT_TRPC
  click LIFE href "../concepts/life-of-an-action-call.md"
  click DATA href "../../packages/data/docs/flows/README.md"
  click ADAPTER_POSTGRES href "../../packages/adapter-postgres/docs/flows/README.md"
  click EVENTS href "../../packages/events/docs/flows/README.md"
  click LIVE href "../../packages/live/docs/flows/README.md"
  click TRANSPORT_GRAPHQL href "../../packages/transport-graphql/docs/flows/README.md"
  click TRANSPORT_HTTP href "../../packages/transport-http/docs/flows/README.md"
  click TRANSPORT_ORPC href "../../packages/transport-orpc/docs/flows/README.md"
  click TRANSPORT_REST href "../../packages/transport-rest/docs/flows/README.md"
  click TRANSPORT_TRPC href "../../packages/transport-trpc/docs/flows/README.md"
  click MODULE_ACCOUNTS href "../../packages/module-accounts/docs/flows/README.md"
  click MODULE_API_KEYS href "../../packages/module-api-keys/docs/flows/README.md"
  click MODULE_AUDIT href "../../packages/module-audit/docs/flows/README.md"
  click MODULE_AUTH href "../../packages/module-auth/docs/flows/README.md"
  click MODULE_MEMBERS href "../../packages/module-members/docs/flows/README.md"
  click CLI href "../../packages/cli/docs/flows/README.md"
  click CLIENT href "../../packages/client/docs/flows/README.md"
  click TESTING href "../../packages/testing/docs/flows/README.md"
  classDef kernel fill:#0072B2,stroke:#0072B2,color:#ffffff
  classDef storage fill:#E69F00,stroke:#E69F00,color:#000000
  classDef runtimeServices fill:#009E73,stroke:#009E73,color:#000000
  classDef transports fill:#CC79A7,stroke:#CC79A7,color:#000000
  classDef modules fill:#D55E00,stroke:#D55E00,color:#000000
  classDef clientsAndTooling fill:#56B4E9,stroke:#56B4E9,color:#000000
  class LIFE kernel
  class DATA,ADAPTER_POSTGRES storage
  class EVENTS,LIVE runtimeServices
  class TRANSPORT_GRAPHQL,TRANSPORT_HTTP,TRANSPORT_ORPC,TRANSPORT_REST,TRANSPORT_TRPC transports
  class MODULE_ACCOUNTS,MODULE_API_KEYS,MODULE_AUDIT,MODULE_AUTH,MODULE_MEMBERS modules
  class CLI,CLIENT,TESTING clientsAndTooling
```

Every package in the map is linked in the table below.

## All flows

<!-- table:all-flows (written by pnpm docs:tables) -->

| Package | Flow | Starts when | Endings |
|---|---|---|---|
| [Core](../../packages/core/README.md) | [Life of an action call](../concepts/life-of-an-action-call.md) | A caller sends an action call | 1: 1 ok |
| [Core](../../packages/core/README.md) | [Start the session of a call](../concepts/start-the-session-of-a-call.md) | A request reaches the session open | 6: 5 refused, 1 other |
| [Core](../../packages/core/README.md) | [Build the scope of a backend or tenant](../concepts/build-the-scope-of-a-backend-or-tenant.md) | A backend or tenant is resolved | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Resolve the credentials of a call](../concepts/resolve-the-credentials-of-a-call.md) | A call's open resolves its principal | 3: 2 refused, 1 other |
| [Core](../../packages/core/README.md) | [Resolve the principal of an app call](../concepts/resolve-the-principal-of-an-app-call.md) | The request carries no operator token | 8: 7 refused, 1 other |
| [Core](../../packages/core/README.md) | [Check expiry and tenant entry](../concepts/check-expiry-and-tenant-entry.md) | The open has resolved the principal | 7: 6 refused, 1 other |
| [Core](../../packages/core/README.md) | [Choose the API version](../concepts/choose-the-api-version.md) | A call opens its session | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Admit and check an action call](../concepts/admit-and-check-an-action-call.md) | The call has an opened session | 7: 6 refused, 1 other |
| [Core](../../packages/core/README.md) | [Apply the quotas and admission rules](../concepts/apply-the-quotas-and-admission-rules.md) | The invoker admits a call | 1: 1 other |
| [Core](../../packages/core/README.md) | [Charge the request rate and slot](../concepts/charge-the-request-rate-and-slot.md) | The invoker admits a call | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Run the admission rules](../concepts/run-the-admission-rules.md) | The rate and slot have passed | 4: 3 refused, 1 other |
| [Core](../../packages/core/README.md) | [Check input and rights of a call](../concepts/check-input-and-rights-of-a-call.md) | A caller invokes an action | 7: 6 refused, 1 other |
| [Core](../../packages/core/README.md) | [Run and answer an action call](../concepts/run-and-answer-an-action-call.md) | An admitted call reaches execute | 7: 6 refused, 1 other |
| [Core](../../packages/core/README.md) | [Start a command](../concepts/start-a-command.md) | A command call reaches the runner | 6: 4 refused, 2 other |
| [Core](../../packages/core/README.md) | [Accept an asynchronous command](../concepts/accept-an-asynchronous-command.md) | Runner passes an async command on | 8: 2 ok, 5 refused, 1 other |
| [Core](../../packages/core/README.md) | [Take the receipt of a command](../concepts/take-the-receipt-of-a-command.md) | A command call starts its run | 7: 1 ok, 5 refused, 1 other |
| [Core](../../packages/core/README.md) | [Load the target and decide](../concepts/load-the-target-and-decide.md) | A command's unit opens | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Write rows, events and reactions](../concepts/write-rows-events-and-reactions.md) | The execute stage runs a command | 8: 7 refused, 1 other |
| [Core](../../packages/core/README.md) | [Shape and send the answer](../concepts/shape-and-send-the-answer.md) | A call's output reaches shape | 6: 2 ok, 4 refused |
| [Core](../../packages/core/README.md) | [Read rows with a generated action](../concepts/read-rows-with-a-generated-action.md) | A generated read is invoked | 3: 2 refused, 1 other |
| [Core](../../packages/core/README.md) | [Read a page with a generated query](../concepts/read-a-page-with-a-generated-query.md) | A caller invokes a generated query | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Read rows by id with a generated get](../concepts/read-rows-by-id-with-a-generated-get.md) | A caller invokes a generated get | 6: 5 refused, 1 other |
| [Core](../../packages/core/README.md) | [Admit a call against quotas](../concepts/admit-a-call-against-quotas.md) | A call reaches admit | 7: 2 refused, 5 other |
| [Core](../../packages/core/README.md) | [Admit an erasure request](../concepts/admit-an-erasure-request.md) | An erasure job reaches admission | 6: 4 refused, 2 other |
| [Core](../../packages/core/README.md) | [Anchor the scopes of a batch](../concepts/anchor-the-scopes-of-a-batch.md) | A batch, a catch-up or a flush names scopes | 7: 7 other |
| [Core](../../packages/core/README.md) | [Answer a client flag document](../concepts/answer-a-client-flag-document.md) | A caller asks core.flag.evaluate | 3: 2 ok, 1 refused |
| [Core](../../packages/core/README.md) | [Answer a compute request](../concepts/answer-a-compute-request.md) | A handler yields a compute | 6: 3 refused, 3 other |
| [Core](../../packages/core/README.md) | [Answer a draft with the interpreter](../concepts/answer-a-draft-with-the-interpreter.md) | A handler returns its draft | 7: 3 refused, 4 other |
| [Core](../../packages/core/README.md) | [Answer a flag request](../concepts/answer-a-flag-request.md) | A handler yields a flag request | 3: 1 refused, 2 other |
| [Core](../../packages/core/README.md) | [Answer a load by its operation](../concepts/answer-a-load-by-its-operation.md) | A visible load is answered | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Answer a maybe request](../concepts/answer-a-maybe-request.md) | A handler calls ifPresent | 4: 4 other |
| [Core](../../packages/core/README.md) | [Answer a query load](../concepts/answer-a-query-load.md) | A visible query load is answered | 6: 5 refused, 1 other |
| [Core](../../packages/core/README.md) | [Answer a random or a perform request](../concepts/answer-a-random-or-a-perform-request.md) | A handler yields random or perform | 4: 3 refused, 1 other |
| [Core](../../packages/core/README.md) | [Answer an ask request](../concepts/answer-an-ask-request.md) | A handler asks a query | 6: 5 refused, 1 other |
| [Core](../../packages/core/README.md) | [Answer an id request](../concepts/answer-an-id-request.md) | A handler yields an id request | 2: 1 refused, 1 other |
| [Core](../../packages/core/README.md) | [Assemble the control store](../concepts/assemble-the-control-store.md) | The runtime calls createControlStore | 1: 1 ok |
| [Core](../../packages/core/README.md) | [Authorize an invoke effect](../concepts/authorize-an-invoke-effect.md) | An invoke effect passed its checks | 7: 5 refused, 2 other |
| [Core](../../packages/core/README.md) | [Begin an effect attempt](../concepts/begin-an-effect-attempt.md) | An effect job needs an attempt | 7: 1 ok, 1 refused, 5 other |
| [Core](../../packages/core/README.md) | [Build a flag snapshot](../concepts/build-a-flag-snapshot.md) | A call builds its flag snapshot | 4: 4 ok |
| [Core](../../packages/core/README.md) | [Build an effect value](../concepts/build-an-effect-value.md) | A decision calls an effect part | 3: 1 ok, 2 refused |
| [Core](../../packages/core/README.md) | [Build schedule entries](../concepts/build-schedule-entries.md) | The registry reads a module schedule | 7: 1 ok, 6 other |
| [Core](../../packages/core/README.md) | [Build the live view of a plan](../concepts/build-the-live-view-of-a-plan.md) | The hub asks for a view of an entity | 8: 1 ok, 6 refused, 1 other |
| [Core](../../packages/core/README.md) | [Build the manifest](../concepts/build-the-manifest.md) | A tool builds a module manifest | 1: 1 ok |
| [Core](../../packages/core/README.md) | [Build the pokes view of a session](../concepts/build-the-pokes-view-of-a-session.md) | A pokes subscribe registers its view | 4: 2 refused, 2 other |
| [Core](../../packages/core/README.md) | [Build the registry](../concepts/build-the-registry.md) | defineApp builds the registry | 3: 2 ok, 1 refused |
| [Core](../../packages/core/README.md) | [Cache and hold quota tokens](../concepts/cache-and-hold-quota-tokens.md) | A request takes its rate tokens | 8: 4 refused, 4 other |
| [Core](../../packages/core/README.md) | [Call through the edge](../concepts/call-through-the-edge.md) | A call or a subscribe is set up | 2: 2 ok |
| [Core](../../packages/core/README.md) | [Cancel a timer](../concepts/cancel-a-timer.md) | A decision returns a cancelTimer effect | 1: 1 other |
| [Core](../../packages/core/README.md) | [Cancel schedule ticks at the stop deadline](../concepts/cancel-schedule-ticks-at-the-stop-deadline.md) | The runtime stops the schedule ticker | 3: 3 ok |
| [Core](../../packages/core/README.md) | [Change the configuration of a tenant](../concepts/change-the-configuration-of-a-tenant.md) | A caller calls a module's config.set | 7: 1 ok, 6 refused |
| [Core](../../packages/core/README.md) | [Charge the failure buckets](../concepts/charge-the-failure-buckets.md) | A call has its outcome | 4: 4 other |
| [Core](../../packages/core/README.md) | [Check a committed manifest](../concepts/check-a-committed-manifest.md) | A tool checks a manifest file | 7: 6 ok, 1 other |
| [Core](../../packages/core/README.md) | [Check a live filter](../concepts/check-a-live-filter.md) | A live view gets a filter | 5: 1 ok, 4 refused |
| [Core](../../packages/core/README.md) | [Check a selection](../concepts/check-a-selection.md) | A transport checks a selection | 7: 6 refused, 1 other |
| [Core](../../packages/core/README.md) | [Check an app before start](../concepts/check-an-app-before-start.md) | defineApp runs the checks | 5: 5 other |
| [Core](../../packages/core/README.md) | [Check an invoke effect](../concepts/check-an-invoke-effect.md) | A decision invokes a command | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Check and append the API version ledger](../concepts/check-and-append-the-api-version-ledger.md) | A tool calls the ledger functions | 4: 3 ok, 1 refused |
| [Core](../../packages/core/README.md) | [Check and stage written items](../concepts/check-and-stage-written-items.md) | A decision returns drafts | 8: 7 refused, 1 other |
| [Core](../../packages/core/README.md) | [Check load visibility and authority](../concepts/check-load-visibility-and-authority.md) | A handler yields a load | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Check source readiness](../concepts/check-source-readiness.md) | A fetcher asks if a source is ready | 5: 5 other |
| [Core](../../packages/core/README.md) | [Check the answer of a principal resolver](../concepts/check-the-answer-of-a-principal-resolver.md) | A resolver answers with a principal | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Check the configuration of a backend](../concepts/check-the-configuration-of-a-backend.md) | createBackend checks config | 3: 2 refused, 1 other |
| [Core](../../packages/core/README.md) | [Check the grant of an erasure](../concepts/check-the-grant-of-an-erasure.md) | An erasure command is accepted | 4: 2 refused, 2 other |
| [Core](../../packages/core/README.md) | [Check the holds on an erasure](../concepts/check-the-holds-on-an-erasure.md) | An erasure job asks for holds | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Check the identifier grammar of an app](../concepts/check-the-identifier-grammar-of-an-app.md) | buildRegistry runs the grammar check | 6: 6 other |
| [Core](../../packages/core/README.md) | [Check the owner of a subject](../concepts/check-the-owner-of-a-subject.md) | An own-subject erasure is admitted | 3: 2 refused, 1 other |
| [Core](../../packages/core/README.md) | [Check the placement and API version of a create](../concepts/check-the-placement-and-version-of-a-create.md) | A create names a placement and an API version | 4: 3 refused, 1 other |
| [Core](../../packages/core/README.md) | [Check the resume token of a live view](../concepts/check-the-resume-token-of-a-live-view.md) | A plan has an after token or none | 4: 2 ok, 2 refused |
| [Core](../../packages/core/README.md) | [Check the values of a configuration](../concepts/check-the-values-of-a-configuration.md) | A module's values are checked | 8: 6 refused, 2 other |
| [Core](../../packages/core/README.md) | [Check version changes of an app](../concepts/check-version-changes-of-an-app.md) | defineApp checks the version changes | 6: 6 other |
| [Core](../../packages/core/README.md) | [Check written rows against the item rules](../concepts/check-written-rows-against-item-rules.md) | The unit has written the rows | 2: 1 refused, 1 other |
| [Core](../../packages/core/README.md) | [Close the compute pool](../concepts/close-the-compute-pool.md) | The runtime stops the pool | 2: 2 other |
| [Core](../../packages/core/README.md) | [Compile a flag and its gate](../concepts/compile-a-flag-and-its-gate.md) | A flag row or a gated action | 6: 2 ok, 4 refused |
| [Core](../../packages/core/README.md) | [Complete an erasure receipt](../concepts/complete-an-erasure-receipt.md) | The last step of an erasure runs | 5: 2 refused, 3 other |
| [Core](../../packages/core/README.md) | [Compose modules into an app](../concepts/compose-modules-into-an-app.md) | defineApp hands over its app | 2: 1 ok, 1 refused |
| [Core](../../packages/core/README.md) | [Compute the work role](../concepts/compute-the-work-role.md) | The workers service starts | 2: 1 ok, 1 refused |
| [Core](../../packages/core/README.md) | [Count API version usage](../concepts/count-api-usage.md) | A call is admitted | 4: 2 ok, 2 other |
| [Core](../../packages/core/README.md) | [Count rows before one](../concepts/count-rows-before-one.md) | A position is counted | 3: 1 refused, 2 other |
| [Core](../../packages/core/README.md) | [Create a backend](../concepts/create-a-backend.md) | A caller calls createBackend | 3: 1 ok, 1 refused, 1 other |
| [Core](../../packages/core/README.md) | [Create a backend in the runtime](../concepts/create-a-backend-in-the-runtime.md) | An operator or the runtime creates a backend | 5: 2 ok, 2 refused, 1 other |
| [Core](../../packages/core/README.md) | [Create a tenant in the runtime](../concepts/create-a-tenant-in-the-runtime.md) | An operator or the runtime creates a tenant | 7: 2 ok, 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Create a tenant row](../concepts/create-a-tenant-row.md) | createTenant is called | 3: 1 ok, 1 refused, 1 other |
| [Core](../../packages/core/README.md) | [Create an invoker](../concepts/create-an-invoker.md) | A runtime builds the invoker | 3: 1 ok, 2 refused |
| [Core](../../packages/core/README.md) | [Decide whether a change concerns a principal](../concepts/decide-whether-a-change-concerns-a-principal.md) | A batch changes rows of a watched entity | 5: 5 other |
| [Core](../../packages/core/README.md) | [Decide with authorization rules](../concepts/decide-with-authorization-rules.md) | A call reaches the rules | 7: 6 refused, 1 other |
| [Core](../../packages/core/README.md) | [Define a deployment](../concepts/define-a-deployment.md) | A deployment file calls defineDeployment | 2: 1 ok, 1 refused |
| [Core](../../packages/core/README.md) | [Define an app from definers](../concepts/define-an-app-from-definers.md) | A module file calls its definers | 8: 1 ok, 7 refused |
| [Core](../../packages/core/README.md) | [Define the API versions of an app](../concepts/define-the-api-versions-of-an-app.md) | A developer calls defineApiVersions | 6: 1 ok, 5 refused |
| [Core](../../packages/core/README.md) | [Derive a surface for an older version](../concepts/derive-a-surface-for-an-older-version.md) | A surface body reaches the version step | 2: 2 ok |
| [Core](../../packages/core/README.md) | [Derive the API surface](../concepts/derive-the-api-surface.md) | A caller derives a surface | 2: 1 ok, 1 other |
| [Core](../../packages/core/README.md) | [Diff two surfaces for a version change](../concepts/diff-two-surfaces-for-a-version-change.md) | A tool compares two surfaces | 2: 2 ok |
| [Core](../../packages/core/README.md) | [Discard a dead letter](../concepts/discard-a-dead-letter.md) | An operator calls core.discardJob | 6: 2 ok, 4 refused |
| [Core](../../packages/core/README.md) | [Drive the workers with a probe](../concepts/drive-the-workers-with-a-probe.md) | A test calls drainJobs | 2: 1 refused, 1 other |
| [Core](../../packages/core/README.md) | [End an effect attempt](../concepts/end-an-effect-attempt.md) | An attempt result is ready | 7: 2 ok, 2 refused, 3 other |
| [Core](../../packages/core/README.md) | [Enqueue a command job](../concepts/enqueue-a-command-job.md) | A decision returns an enqueue effect | 7: 6 refused, 1 other |
| [Core](../../packages/core/README.md) | [Enqueue a schedule tick](../concepts/enqueue-a-schedule-tick.md) | A backend task takes its due ticks | 7: 2 ok, 5 other |
| [Core](../../packages/core/README.md) | [Enqueue the hooks of a tenant](../concepts/enqueue-the-hooks-of-a-tenant.md) | The runtime enqueues the hooks of a new tenant | 3: 3 other |
| [Core](../../packages/core/README.md) | [Erase a stream](../concepts/erase-a-stream.md) | A stream of the subject is visited | 6: 6 other |
| [Core](../../packages/core/README.md) | [Erase an effect](../concepts/erase-an-effect.md) | An effect names the subject | 2: 2 other |
| [Core](../../packages/core/README.md) | [Erase the principals of a subject](../concepts/erase-the-principals-of-a-subject.md) | The principals of a subject are erased | 1: 1 other |
| [Core](../../packages/core/README.md) | [Explain a command and its effects](../concepts/explain-a-command-and-its-effects.md) | An operator asks for a trace | 2: 1 ok, 1 refused |
| [Core](../../packages/core/README.md) | [Fetch from an executor](../concepts/fetch-from-an-executor.md) | An executor calls egress.fetch | 8: 6 refused, 2 other |
| [Core](../../packages/core/README.md) | [Find departed scopes](../concepts/find-departed-scopes.md) | The restore check lists vanished marks | 2: 2 other |
| [Core](../../packages/core/README.md) | [Find rows by a scan](../concepts/find-rows-by-a-scan.md) | A find gets a scan plan | 4: 2 refused, 2 other |
| [Core](../../packages/core/README.md) | [Find the rows a subject owns](../concepts/find-the-rows-a-subject-owns.md) | A walk over the rows of a subject | 3: 3 other |
| [Core](../../packages/core/README.md) | [Find the scopes behind their anchors](../concepts/find-the-scopes-behind-their-anchors.md) | A tool calls connectRewindCheck | 3: 2 ok, 1 other |
| [Core](../../packages/core/README.md) | [Find the session and scope of a call](../concepts/find-the-session-and-scope-of-a-call.md) | A stage needs the session of a call | 5: 1 ok, 3 refused, 1 other |
| [Core](../../packages/core/README.md) | [Find the tenant of a request](../concepts/find-the-tenant-of-a-request.md) | The open resolves the scope | 6: 4 refused, 2 other |
| [Core](../../packages/core/README.md) | [Fire a schedule](../concepts/fire-a-schedule.md) | The runtime starts the schedule ticker | 3: 3 ok |
| [Core](../../packages/core/README.md) | [Follow the flag change feed](../concepts/follow-the-flag-change-feed.md) | A refresh or a start follows the feed | 2: 2 ok |
| [Core](../../packages/core/README.md) | [Handle an HTTP exchange](../concepts/handle-an-http-exchange.md) | A transport serves a request | 7: 1 ok, 5 refused, 1 other |
| [Core](../../packages/core/README.md) | [Hash and report a surface](../concepts/hash-and-report-a-surface.md) | A caller needs a hash, report or problems | 4: 4 ok |
| [Core](../../packages/core/README.md) | [Hold a connection slot](../concepts/hold-a-connection-slot.md) | A stream or socket opens | 5: 2 refused, 3 other |
| [Core](../../packages/core/README.md) | [Hold and record the replay ledger](../concepts/hold-and-record-the-replay-ledger.md) | The restore check calls replayLedger | 2: 2 other |
| [Core](../../packages/core/README.md) | [Hold and restore a backend](../concepts/hold-and-restore-a-backend.md) | A call or job reaches a tenant | 2: 1 refused, 1 other |
| [Core](../../packages/core/README.md) | [Inspect the queues](../concepts/inspect-the-queues.md) | An operator calls a job query | 6: 2 ok, 4 refused |
| [Core](../../packages/core/README.md) | [Issue and reveal a secret](../concepts/issue-and-reveal-a-secret.md) | A handler yields a secret request | 6: 4 refused, 2 other |
| [Core](../../packages/core/README.md) | [Issue and verify a token](../concepts/issue-and-verify-a-token.md) | A caller asks the key service | 7: 4 ok, 2 refused, 1 other |
| [Core](../../packages/core/README.md) | [Judge a pokes token](../concepts/judge-a-pokes-token.md) | A resume token meets a pokes view | 6: 2 refused, 4 other |
| [Core](../../packages/core/README.md) | [Keep a live connection](../concepts/keep-a-live-connection.md) | A subscribe has its source plan | 6: 4 ok, 2 refused |
| [Core](../../packages/core/README.md) | [Keep the concurrency leases](../concepts/keep-the-concurrency-leases.md) | The lease keeper starts | 4: 4 other |
| [Core](../../packages/core/README.md) | [Keep the memberships of a fill](../concepts/keep-the-memberships-of-a-fill.md) | A fill returns memberships | 3: 2 refused, 1 other |
| [Core](../../packages/core/README.md) | [List consumers](../concepts/list-consumers.md) | An operator calls core.consumerList | 3: 1 ok, 1 refused, 1 other |
| [Core](../../packages/core/README.md) | [List the deprecation notices of a call](../concepts/list-the-deprecation-notices-of-a-call.md) | A transport asks for the notices of a call | 4: 4 ok |
| [Core](../../packages/core/README.md) | [Locate the hook of a hook job](../concepts/locate-the-hook-of-a-hook-job.md) | The invoker takes a call that comes from a hook job | 2: 1 refused, 1 other |
| [Core](../../packages/core/README.md) | [Lock sealed rows](../concepts/lock-sealed-rows.md) | Rows are locked through the sealing store | 4: 2 refused, 2 other |
| [Core](../../packages/core/README.md) | [Manage keys and the ledger](../concepts/manage-keys-and-the-ledger.md) | A caller needs a key or a ledger entry | 1: 1 ok |
| [Core](../../packages/core/README.md) | [Normalize and override authorization rules](../concepts/normalize-and-override-authorization-rules.md) | An app declares its rules | 7: 6 refused, 1 other |
| [Core](../../packages/core/README.md) | [Open a process state](../concepts/open-a-process-state.md) | A cached state is read | 3: 3 other |
| [Core](../../packages/core/README.md) | [Open a process subject](../concepts/open-a-process-subject.md) | A process job is read | 3: 3 other |
| [Core](../../packages/core/README.md) | [Open a stored row](../concepts/open-a-stored-row.md) | A stored row is read | 4: 4 other |
| [Core](../../packages/core/README.md) | [Open sealed output and input](../concepts/open-sealed-output-and-input.md) | A replay or a job opens stored data | 3: 2 refused, 1 other |
| [Core](../../packages/core/README.md) | [Open sealed rows and events](../concepts/open-sealed-rows-and-events.md) | A read returns stored data | 1: 1 other |
| [Core](../../packages/core/README.md) | [Open stored events](../concepts/open-stored-events.md) | Events are read on a unit | 4: 4 other |
| [Core](../../packages/core/README.md) | [Open stored records](../concepts/open-stored-records.md) | Records of a stream are read | 5: 5 other |
| [Core](../../packages/core/README.md) | [Open the input of an effect attempt](../concepts/open-the-input-of-an-effect-attempt.md) | An attempt passed the row checks | 5: 1 refused, 4 other |
| [Core](../../packages/core/README.md) | [Open the resolver kit](../concepts/open-the-resolver-kit.md) | The open needs a resolver kit | 2: 2 other |
| [Core](../../packages/core/README.md) | [Pause a queue](../concepts/pause-a-queue.md) | An operator calls core.pauseQueue | 5: 1 ok, 4 refused |
| [Core](../../packages/core/README.md) | [Perform an effect executor](../concepts/perform-an-effect-executor.md) | An attempt began and holds its input | 6: 2 refused, 4 other |
| [Core](../../packages/core/README.md) | [Perform an effect in prepare](../concepts/perform-an-effect-in-prepare.md) | prepare asks to perform an effect | 4: 3 refused, 1 other |
| [Core](../../packages/core/README.md) | [Perform the effects of a decision](../concepts/perform-the-effects-of-a-decision.md) | A decision wrote its events | 1: 1 other |
| [Core](../../packages/core/README.md) | [Perform the effects of a resolver](../concepts/perform-the-effects-of-a-resolver.md) | The open has a principal and effects | 6: 4 refused, 2 other |
| [Core](../../packages/core/README.md) | [Place the files of a module](../concepts/place-the-files-of-a-module.md) | A file path reaches the scan | 7: 6 ok, 1 other |
| [Core](../../packages/core/README.md) | [Plan a prefix comparison](../concepts/plan-a-prefix-comparison.md) | A startsWith on a personal field | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Plan an equality comparison](../concepts/plan-an-equality-comparison.md) | An equality test on a personal field | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Plan the encryption of personal data](../concepts/plan-the-encryption-of-personal-data.md) | A read names a field in its condition | 4: 2 refused, 2 other |
| [Core](../../packages/core/README.md) | [Reach an erasure](../concepts/reach-an-erasure.md) | An erasure reaches its reach step | 6: 2 refused, 4 other |
| [Core](../../packages/core/README.md) | [Read a limit from the quota cache](../concepts/read-a-limit-from-the-quota-cache.md) | A call asks for a quota limit | 3: 2 refused, 1 other |
| [Core](../../packages/core/README.md) | [Read and write the API version ledger file](../concepts/read-and-write-the-api-version-ledger-file.md) | A tool reads or writes ledger.json | 6: 2 ok, 4 refused |
| [Core](../../packages/core/README.md) | [Read the candidates of a scan](../concepts/read-the-candidates-of-a-scan.md) | A scan reads its candidates | 2: 1 refused, 1 other |
| [Core](../../packages/core/README.md) | [Read the changes of a query](../concepts/read-the-changes-of-a-query.md) | A caller invokes a generated queryChanges | 6: 3 ok, 3 refused |
| [Core](../../packages/core/README.md) | [Read the changes of an entity](../concepts/read-the-changes-of-an-entity.md) | A caller invokes a generated changes | 6: 3 ok, 3 refused |
| [Core](../../packages/core/README.md) | [Read the configuration of a tenant](../concepts/read-the-configuration-of-a-tenant.md) | A caller calls a module's config.get | 4: 1 ok, 3 refused |
| [Core](../../packages/core/README.md) | [Read the history of a row](../concepts/read-the-history-of-a-row.md) | A caller invokes a generated history | 4: 1 ok, 3 refused |
| [Core](../../packages/core/README.md) | [Rebuild a scope](../concepts/rebuild-a-scope.md) | A caller calls control.rebuild | 4: 1 ok, 3 refused |
| [Core](../../packages/core/README.md) | [Receive a clock value](../concepts/receive-a-clock-value.md) | A write reads the last clock value | 3: 3 other |
| [Core](../../packages/core/README.md) | [Record a retention run](../concepts/record-a-retention-run.md) | A caller records or lists runs | 3: 2 ok, 1 refused |
| [Core](../../packages/core/README.md) | [Record an erasure](../concepts/record-an-erasure.md) | An erasure job passed its checks | 3: 1 ok, 1 refused, 1 other |
| [Core](../../packages/core/README.md) | [Record an external effect](../concepts/record-an-external-effect.md) | A decision returns an external effect | 8: 6 refused, 2 other |
| [Core](../../packages/core/README.md) | [Redecide after a definition change](../concepts/redecide-after-a-definition-change.md) | A caller redecides a command id | 8: 3 ok, 5 refused |
| [Core](../../packages/core/README.md) | [Refresh the flag targeting](../concepts/refresh-the-flag-targeting.md) | A snapshot calls fresh | 7: 7 ok |
| [Core](../../packages/core/README.md) | [Refresh the head entry of the ledger](../concepts/refresh-the-head-entry-of-the-ledger.md) | A tool calls refreshHeadEntry | 3: 2 ok, 1 refused |
| [Core](../../packages/core/README.md) | [Refresh the process state cache](../concepts/refresh-the-process-state-cache.md) | A process reaction job opens | 5: 2 refused, 3 other |
| [Core](../../packages/core/README.md) | [Refuse a read the replay cannot answer](../concepts/refuse-a-read-the-replay-cannot-answer.md) | A replayed handler reads rows | 4: 3 refused, 1 other |
| [Core](../../packages/core/README.md) | [Refuse at a closed gate](../concepts/refuse-at-a-closed-gate.md) | A call reaches a gated action | 4: 3 refused, 1 other |
| [Core](../../packages/core/README.md) | [Refuse two parts for one mount](../concepts/refuse-two-parts-for-one-mount.md) | A placed part reaches the second check | 3: 3 ok |
| [Core](../../packages/core/README.md) | [Register placements and processes](../concepts/register-placements-and-processes.md) | The runtime connects at start | 4: 1 ok, 3 refused |
| [Core](../../packages/core/README.md) | [Render the manifest text](../concepts/render-the-manifest-text.md) | A scanned module is rendered | 2: 2 ok |
| [Core](../../packages/core/README.md) | [Replay a dead letter](../concepts/replay-a-dead-letter.md) | An operator calls core.replayJob | 6: 2 ok, 4 refused |
| [Core](../../packages/core/README.md) | [Replay events into rows](../concepts/replay-events-into-rows.md) | A re-decide replays a recorded command | 7: 4 refused, 3 other |
| [Core](../../packages/core/README.md) | [Replay the inline reactions of a command](../concepts/replay-the-inline-reactions-of-a-command.md) | A re-decide has re-decided the command | 3: 1 refused, 2 other |
| [Core](../../packages/core/README.md) | [Request an erasure from an effect](../concepts/request-an-erasure-from-an-effect.md) | A decision returns an eraseOwnSubject effect | 7: 6 refused, 1 other |
| [Core](../../packages/core/README.md) | [Rerun the hooks of a tenant](../concepts/rerun-the-hooks-of-a-tenant.md) | An operator reruns the hooks of a tenant | 3: 1 refused, 2 other |
| [Core](../../packages/core/README.md) | [Resolve a relation reach](../concepts/resolve-a-relation-reach.md) | core.me meets a relation quantifier | 2: 2 other |
| [Core](../../packages/core/README.md) | [Resolve an operator token](../concepts/resolve-an-operator-token.md) | An operator host gets a token | 6: 4 refused, 2 other |
| [Core](../../packages/core/README.md) | [Resolve flag targeting](../concepts/resolve-flag-targeting.md) | The flag chain asks core.targeting | 7: 5 ok, 2 other |
| [Core](../../packages/core/README.md) | [Resume a queue](../concepts/resume-a-queue.md) | An operator calls core.resumeQueue | 5: 2 ok, 3 refused |
| [Core](../../packages/core/README.md) | [Retire an API version](../concepts/retire-an-api-version.md) | An operator calls core.retireApiVersion | 7: 1 ok, 5 refused, 1 other |
| [Core](../../packages/core/README.md) | [Reveal a secret](../concepts/reveal-a-secret.md) | A caller reveals a secret reference | 4: 2 ok, 2 refused |
| [Core](../../packages/core/README.md) | [Reveal a secret in an executor](../concepts/reveal-a-secret-in-an-executor.md) | An executor calls secrets.reveal | 6: 4 refused, 2 other |
| [Core](../../packages/core/README.md) | [Route a subscribe to a live plan](../concepts/route-a-subscribe-to-a-live-plan.md) | A caller iterates subscribe | 5: 2 ok, 1 refused, 2 other |
| [Core](../../packages/core/README.md) | [Run a command](../concepts/run-a-command.md) | A command reaches runCommand | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Run a control command](../concepts/run-a-control-command.md) | The runtime runs a control command | 4: 1 ok, 2 refused, 1 other |
| [Core](../../packages/core/README.md) | [Run a job in the compute pool](../concepts/run-a-job-in-the-compute-pool.md) | A caller asks for a hash or verify | 5: 3 refused, 2 other |
| [Core](../../packages/core/README.md) | [Run a reaction chain](../concepts/run-a-reaction-chain.md) | A decision's events are written | 5: 1 refused, 4 other |
| [Core](../../packages/core/README.md) | [Run a schedule pass](../concepts/run-a-schedule-pass.md) | The ticker runs a pass for a namespace | 4: 4 other |
| [Core](../../packages/core/README.md) | [Run an effect deadline job](../concepts/run-an-effect-deadline-job.md) | A worker takes a deadline job | 4: 2 ok, 2 refused |
| [Core](../../packages/core/README.md) | [Run an effect job](../concepts/run-an-effect-job.md) | A worker takes an effect job | 5: 5 other |
| [Core](../../packages/core/README.md) | [Run an invoke effect](../concepts/run-an-invoke-effect.md) | A decision invokes a command | 5: 3 refused, 2 other |
| [Core](../../packages/core/README.md) | [Run an invoked command in the unit](../concepts/run-an-invoked-command-in-the-unit.md) | An invoked command is cleared to run | 5: 1 refused, 4 other |
| [Core](../../packages/core/README.md) | [Run retention and re-enqueue unsettled effects](../concepts/run-retention-and-reenqueue-effects.md) | A restore or rebuild reaches a scope | 3: 2 ok, 1 other |
| [Core](../../packages/core/README.md) | [Run the hooks of a backend or tenant](../concepts/run-the-hooks-of-a-backend-or-tenant.md) | The runtime runs the hooks of one kind | 4: 4 other |
| [Core](../../packages/core/README.md) | [Run the principal enrichers](../concepts/run-the-principal-enrichers.md) | The open has a resolved principal | 4: 1 refused, 3 other |
| [Core](../../packages/core/README.md) | [Run the principal resolvers](../concepts/run-the-principal-resolvers.md) | The open runs the resolvers | 8: 3 refused, 5 other |
| [Core](../../packages/core/README.md) | [Scrub receipt fingerprints](../concepts/scrub-receipt-fingerprints.md) | An erasure scrubs kept receipts | 3: 3 other |
| [Core](../../packages/core/README.md) | [Scrub the flag principals](../concepts/scrub-the-flag-principals.md) | An erasure scrubs the flag rules | 3: 3 other |
| [Core](../../packages/core/README.md) | [Seal a process event](../concepts/seal-a-process-event.md) | An event is appended to a process stream | 4: 2 refused, 2 other |
| [Core](../../packages/core/README.md) | [Seal a process state](../concepts/seal-a-process-state.md) | A process state is cached | 2: 2 other |
| [Core](../../packages/core/README.md) | [Seal a process subject](../concepts/seal-a-process-subject.md) | A process job is stored | 2: 2 other |
| [Core](../../packages/core/README.md) | [Seal and open write-path data](../concepts/seal-and-open-write-path-data.md) | A command opens its decision | 5: 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Seal effect input and output](../concepts/seal-effect-input-and-output.md) | A decision requests an effect | 8: 1 ok, 7 refused |
| [Core](../../packages/core/README.md) | [Seal stream records](../concepts/seal-stream-records.md) | Records are appended to a stream | 5: 3 refused, 2 other |
| [Core](../../packages/core/README.md) | [Seal the input of a job](../concepts/seal-the-input-of-a-job.md) | A command job is queued | 6: 1 ok, 5 refused |
| [Core](../../packages/core/README.md) | [Seal the output of an effect](../concepts/seal-the-output-of-an-effect.md) | An executor answered | 5: 1 ok, 4 refused |
| [Core](../../packages/core/README.md) | [Seal the personal values of a row](../concepts/seal-the-personal-values-of-a-row.md) | A row is inserted or updated | 5: 3 refused, 2 other |
| [Core](../../packages/core/README.md) | [Search sealed rows](../concepts/search-sealed-rows.md) | A search runs through the sealing store | 3: 1 refused, 2 other |
| [Core](../../packages/core/README.md) | [Seed schedule rows](../concepts/seed-schedule-rows.md) | A pass starts with seeding | 4: 4 other |
| [Core](../../packages/core/README.md) | [Set a timer](../concepts/set-a-timer.md) | A decision returns a setTimer effect | 7: 6 refused, 1 other |
| [Core](../../packages/core/README.md) | [Set up a subscribe](../concepts/set-up-a-subscribe.md) | A subscribe starts its setup | 7: 4 refused, 3 other |
| [Core](../../packages/core/README.md) | [Settle after a failed end](../concepts/settle-after-a-failed-end.md) | The end unit threw | 6: 2 ok, 1 refused, 3 other |
| [Core](../../packages/core/README.md) | [Settle an effect](../concepts/settle-an-effect.md) | A job settles an effect | 4: 1 refused, 3 other |
| [Core](../../packages/core/README.md) | [Settle an external effect](../concepts/settle-an-external-effect.md) | A decision returns a settle effect | 6: 5 refused, 1 other |
| [Core](../../packages/core/README.md) | [Shred the keys of a subject](../concepts/shred-the-keys-of-a-subject.md) | An erasure calls shredStep | 4: 1 ok, 2 refused, 1 other |
| [Core](../../packages/core/README.md) | [Spend a credential](../concepts/spend-a-credential.md) | The open has a redemption | 6: 4 refused, 2 other |
| [Core](../../packages/core/README.md) | [Start a hybrid clock](../concepts/start-a-hybrid-clock.md) | A process makes its clock | 3: 3 other |
| [Core](../../packages/core/README.md) | [Start an erasure](../concepts/start-an-erasure.md) | A job of core.eraseSubject runs | 7: 1 ok, 5 refused, 1 other |
| [Core](../../packages/core/README.md) | [Start and stop the anchoring](../concepts/start-and-stop-the-anchoring.md) | The runtime starts the anchoring | 4: 4 other |
| [Core](../../packages/core/README.md) | [Start and stop the runtime](../concepts/start-and-stop-the-runtime.md) | A process calls startRuntime | 6: 1 ok, 2 refused, 3 other |
| [Core](../../packages/core/README.md) | [Stop the runtime](../concepts/stop-the-runtime.md) | A caller calls Runtime.stop | 3: 2 ok, 1 other |
| [Core](../../packages/core/README.md) | [Store and read through the storage contract](../concepts/store-and-read-through-the-storage-contract.md) | A caller opens a unit | 6: 1 ok, 2 refused, 3 other |
| [Core](../../packages/core/README.md) | [Take a concurrency lease](../concepts/take-a-concurrency-lease.md) | A call asks for a slot | 5: 2 refused, 3 other |
| [Core](../../packages/core/README.md) | [Take and run a job batch](../concepts/take-and-run-a-job-batch.md) | A fetcher wakes or its poll is due | 7: 1 ok, 6 other |
| [Core](../../packages/core/README.md) | [Tick the hybrid clock](../concepts/tick-the-hybrid-clock.md) | A write asks for a reading | 2: 2 other |
| [Core](../../packages/core/README.md) | [Translate a call across versions](../concepts/translate-a-call-across-versions.md) | A call at an older version | 6: 3 refused, 3 other |
| [Core](../../packages/core/README.md) | [Turn an error into a job outcome](../concepts/turn-an-error-into-a-job-outcome.md) | A job attempt fails with an error | 4: 1 refused, 3 other |
| [Core](../../packages/core/README.md) | [Unpark a stream](../concepts/unpark-a-stream.md) | An operator calls core.unparkStream | 7: 2 ok, 4 refused, 1 other |
| [Core](../../packages/core/README.md) | [Verify a secret token](../concepts/verify-a-secret-token.md) | A handler yields a verify | 4: 1 refused, 3 other |
| [Core](../../packages/core/README.md) | [Verify the chain against its anchors](../concepts/verify-the-chain-against-its-anchors.md) | A tool calls verifyAnchors | 6: 5 ok, 1 other |
| [Core](../../packages/core/README.md) | [Watch an action for a result](../concepts/watch-an-action-for-a-result.md) | A live kernel needs a watch action | 2: 2 ok |
| [Core](../../packages/core/README.md) | [Write and read the ledger file](../concepts/write-and-read-the-ledger-file.md) | A caller uses the ledger file | 9: 4 ok, 5 other |
| [Core](../../packages/core/README.md) | [Write the deprecation and sunset headers](../concepts/write-the-deprecation-and-sunset-headers.md) | A transport or the CLI handles a declared date | 5: 5 ok |
| [Core](../../packages/core/README.md) | [Write the manifest file](../concepts/write-the-manifest-file.md) | A tool writes a manifest file | 4: 2 ok, 2 other |
| [Data](../../packages/data/docs/flows/README.md) | [Run a unit of work](../../packages/data/docs/flows/run-a-unit-of-work.md) | A caller runs a unit on a PGlite adapter | 6: 1 ok, 1 refused, 4 other |
| [Data](../../packages/data/docs/flows/README.md) | [Decode a cursor](../../packages/data/docs/flows/decode-a-cursor.md) | A caller decodes a page cursor | 7: 1 ok, 6 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Take jobs](../../packages/data/docs/flows/take-jobs.md) | A worker takes jobs from a queue | 5: 3 ok, 2 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Enqueue a job](../../packages/data/docs/flows/enqueue-a-job.md) | A unit enqueues a job | 7: 2 ok, 4 refused, 1 other |
| [Data](../../packages/data/docs/flows/README.md) | [Apply the key of a job](../../packages/data/docs/flows/apply-the-key-of-a-job.md) | An enqueue with a job key | 4: 3 ok, 1 other |
| [Data](../../packages/data/docs/flows/README.md) | [Resolve the group of a job](../../packages/data/docs/flows/resolve-the-group-of-a-job.md) | An enqueue names a job group | 4: 2 ok, 2 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Provision a job group](../../packages/data/docs/flows/provision-a-job-group.md) | A unit provisions a job group | 4: 1 ok, 3 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Complete a job](../../packages/data/docs/flows/complete-a-job.md) | A worker completes a job attempt | 4: 3 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Renew job leases](../../packages/data/docs/flows/renew-job-leases.md) | A worker renews job leases | 3: 2 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Release jobs](../../packages/data/docs/flows/release-jobs.md) | A worker releases job attempts | 4: 3 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Promote scheduled jobs](../../packages/data/docs/flows/promote-scheduled-jobs.md) | A caller promotes due jobs | 3: 2 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Cancel jobs by key](../../packages/data/docs/flows/cancel-jobs-by-key.md) | A caller cancels jobs by key | 3: 2 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Purge jobs of principals](../../packages/data/docs/flows/purge-jobs-of-principals.md) | An erasure purges jobs of principals | 3: 2 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Read the kept jobs of principals](../../packages/data/docs/flows/read-the-kept-jobs-of-principals.md) | An erasure reads the jobs its purge kept | 1: 1 ok |
| [Data](../../packages/data/docs/flows/README.md) | [Purge job history](../../packages/data/docs/flows/purge-job-history.md) | A retention pass purges job history | 4: 1 ok, 3 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Count queued jobs](../../packages/data/docs/flows/count-queued-jobs.md) | A caller counts queued jobs | 2: 1 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Check a job key](../../packages/data/docs/flows/check-a-job-key.md) | A caller checks a job key | 2: 2 ok |
| [Data](../../packages/data/docs/flows/README.md) | [Read queue stats](../../packages/data/docs/flows/read-queue-stats.md) | A caller reads queue stats | 1: 1 ok |
| [Data](../../packages/data/docs/flows/README.md) | [Inspect jobs](../../packages/data/docs/flows/inspect-jobs.md) | A caller inspects jobs or lanes | 5: 4 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Bury a job](../../packages/data/docs/flows/bury-a-job.md) | A unit buries a job | 6: 1 ok, 4 refused, 1 other |
| [Data](../../packages/data/docs/flows/README.md) | [Replay a dead job](../../packages/data/docs/flows/replay-a-dead-job.md) | A unit replays a dead job | 5: 4 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Discard a dead job](../../packages/data/docs/flows/discard-a-dead-job.md) | A unit discards a dead job | 4: 3 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Compile a row query](../../packages/data/docs/flows/compile-a-row-query.md) | An adapter compiles a row query | 8: 1 ok, 6 refused, 1 other |
| [Data](../../packages/data/docs/flows/README.md) | [Read a row page](../../packages/data/docs/flows/read-a-row-page.md) | An adapter reads the raw rows | 2: 1 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Apply a migration file](../../packages/data/docs/flows/apply-a-migration-file.md) | A planner applies a migration file | 7: 3 refused, 4 other |
| [Data](../../packages/data/docs/flows/README.md) | [Provision a namespace](../../packages/data/docs/flows/provision-a-namespace.md) | A caller provisions a namespace | 3: 3 other |
| [Data](../../packages/data/docs/flows/README.md) | [Apply framework steps](../../packages/data/docs/flows/apply-framework-steps.md) | A provision applies the framework track | 4: 1 ok, 2 refused, 1 other |
| [Data](../../packages/data/docs/flows/README.md) | [Introspect a catalogue](../../packages/data/docs/flows/introspect-a-catalogue.md) | A caller introspects a database | 4: 2 ok, 2 other |
| [Data](../../packages/data/docs/flows/README.md) | [Compare a catalogue](../../packages/data/docs/flows/compare-a-catalogue.md) | A check compares a catalogue | 1: 1 ok |
| [Data](../../packages/data/docs/flows/README.md) | [Load migrations](../../packages/data/docs/flows/load-migrations.md) | A tool loads module migrations | 5: 2 ok, 2 refused, 1 other |
| [Data](../../packages/data/docs/flows/README.md) | [Order tracks](../../packages/data/docs/flows/order-tracks.md) | A tool orders tracks | 3: 1 ok, 2 other |
| [Data](../../packages/data/docs/flows/README.md) | [Diff two snapshots](../../packages/data/docs/flows/diff-two-snapshots.md) | A planner diffs two snapshots | 2: 1 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Plan a track](../../packages/data/docs/flows/plan-a-track.md) | A planner plans a track | 3: 2 ok, 1 other |
| [Data](../../packages/data/docs/flows/README.md) | [Apply pending migrations](../../packages/data/docs/flows/apply-pending-migrations.md) | A tool applies pending migrations | 4: 1 ok, 2 refused, 1 other |
| [Data](../../packages/data/docs/flows/README.md) | [Check migration history](../../packages/data/docs/flows/check-migration-history.md) | A planner checks the history | 2: 2 ok |
| [Data](../../packages/data/docs/flows/README.md) | [Create a memory adapter](../../packages/data/docs/flows/create-a-memory-adapter.md) | A deployment creates a memory adapter | 2: 1 ok, 1 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Run a memory unit](../../packages/data/docs/flows/run-a-memory-unit.md) | A caller runs a memory unit | 5: 1 ok, 2 refused, 2 other |
| [Data](../../packages/data/docs/flows/README.md) | [Take the next serial](../../packages/data/docs/flows/take-the-next-serial.md) | A unit takes serial values | 5: 1 ok, 4 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Append stream records](../../packages/data/docs/flows/append-stream-records.md) | A unit appends stream records | 4: 1 ok, 3 refused |
| [Data](../../packages/data/docs/flows/README.md) | [Wake from the memory feed](../../packages/data/docs/flows/wake-from-the-memory-feed.md) | A reader reads the memory feed | 1: 1 other |
| [Data](../../packages/data/docs/flows/README.md) | [Poll the change feed](../../packages/data/docs/flows/poll-the-change-feed.md) | A reader waits for change wakes | 1: 1 other |
| [Data](../../packages/data/docs/flows/README.md) | [Poll the job wakes](../../packages/data/docs/flows/poll-the-job-wakes.md) | A worker polls for job wakes | 1: 1 other |
| [Data](../../packages/data/docs/flows/README.md) | [Wake a job reader](../../packages/data/docs/flows/wake-a-job-reader.md) | A job reader listens for wakes | 1: 1 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Create the adapter](../../packages/adapter-postgres/docs/flows/create-the-adapter.md) | A deployment creates the adapter | 3: 1 ok, 2 refused |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Connect the adapter](../../packages/adapter-postgres/docs/flows/connect-the-adapter.md) | A deployment connects the adapter | 5: 1 ok, 3 refused, 1 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Check the server and the role](../../packages/adapter-postgres/docs/flows/check-the-server-and-the-role.md) | The adapter opens its first connection | 5: 1 ok, 3 refused, 1 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Run a unit of work](../../packages/adapter-postgres/docs/flows/run-a-unit-of-work.md) | A caller runs a unit of work | 5: 1 ok, 2 refused, 2 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Map a driver error of a unit](../../packages/adapter-postgres/docs/flows/map-a-driver-error-of-a-unit.md) | A driver error reaches the adapter | 7: 4 refused, 3 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Publish a broadcast](../../packages/adapter-postgres/docs/flows/publish-a-broadcast.md) | A caller publishes on a channel | 5: 1 ok, 4 refused |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Subscribe to a broadcast](../../packages/adapter-postgres/docs/flows/subscribe-to-a-broadcast.md) | A caller subscribes to a channel | 6: 2 ok, 4 refused |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Send a wake-up after commit](../../packages/adapter-postgres/docs/flows/send-a-wake-up-after-commit.md) | A unit of work commits | 3: 3 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Read event wake-ups](../../packages/adapter-postgres/docs/flows/read-event-wake-ups.md) | A reader asks for event wake-ups | 3: 3 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Poll the heads](../../packages/adapter-postgres/docs/flows/poll-the-heads.md) | A reader needs the heads polled | 4: 4 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Read job wake-ups](../../packages/adapter-postgres/docs/flows/read-job-wake-ups.md) | A worker asks for job wake-ups | 2: 2 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Keep a listen connection](../../packages/adapter-postgres/docs/flows/keep-a-listen-connection.md) | A feed or broadcast opens a session | 4: 4 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Check the health of the adapter](../../packages/adapter-postgres/docs/flows/check-the-health-of-the-adapter.md) | A caller asks for the health | 3: 3 ok |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Read the cluster identity](../../packages/adapter-postgres/docs/flows/read-the-cluster-identity.md) | A caller reads the cluster identity | 3: 1 ok, 1 refused, 1 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Close the adapter](../../packages/adapter-postgres/docs/flows/close-the-adapter.md) | A deployment closes the adapter | 4: 4 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Close the change feed](../../packages/adapter-postgres/docs/flows/close-the-change-feed.md) | The adapter closes the change feed | 2: 2 other |
| [PostgreSQL adapter](../../packages/adapter-postgres/docs/flows/README.md) | [Close the broadcast](../../packages/adapter-postgres/docs/flows/close-the-broadcast.md) | The adapter closes the broadcast | 2: 2 other |
| [Events](../../packages/events/docs/flows/README.md) | [Start the consumers worker](../../packages/events/docs/flows/start-the-consumers-worker.md) | The runtime starts the consumers worker | 3: 1 ok, 2 refused |
| [Events](../../packages/events/docs/flows/README.md) | [Unpark a parked stream](../../packages/events/docs/flows/unpark-a-parked-stream.md) | A caller unparks a parked stream | 7: 2 ok, 4 refused, 1 other |
| [Events](../../packages/events/docs/flows/README.md) | [Enqueue reaction jobs](../../packages/events/docs/flows/enqueue-reaction-jobs.md) | The runner hands a batch to core.reactions | 4: 2 refused, 2 other |
| [Events](../../packages/events/docs/flows/README.md) | [Finish an erasure record](../../packages/events/docs/flows/finish-an-erasure-record.md) | The erasure worker takes a record | 7: 7 other |
| [Events](../../packages/events/docs/flows/README.md) | [Erase one subject](../../packages/events/docs/flows/erase-one-subject.md) | The erasure worker runs a record | 5: 2 refused, 3 other |
| [Events](../../packages/events/docs/flows/README.md) | [Run a retention pass](../../packages/events/docs/flows/run-a-retention-pass.md) | A scheduled pass or pass() starts | 4: 4 other |
| [Events](../../packages/events/docs/flows/README.md) | [Retain one scope](../../packages/events/docs/flows/retain-one-scope.md) | A retention pass retains one scope | 4: 4 other |
| [Events](../../packages/events/docs/flows/README.md) | [Erase a subject](../concepts/erase-a-subject.md) | An erasure job is taken | 1: 1 ok |
| [Live](../../packages/live/docs/flows/README.md) | [Issue a ticket](../../packages/live/docs/flows/issue-a-ticket.md) | A signed-in person calls live.ticket | 5: 1 ok, 3 refused, 1 other |
| [Live](../../packages/live/docs/flows/README.md) | [Redeem a ticket](../../packages/live/docs/flows/redeem-a-ticket.md) | A carrier presents a stream ticket | 6: 4 refused, 2 other |
| [Live](../../packages/live/docs/flows/README.md) | [Subscribe to an entity](../../packages/live/docs/flows/subscribe-to-an-entity.md) | A subscriber reads hub.entity | 8: 2 refused, 6 other |
| [Live](../../packages/live/docs/flows/README.md) | [Deliver changes to an entity subscription](../../packages/live/docs/flows/deliver-changes-to-an-entity-subscription.md) | A reader hands a batch to a live stream | 7: 7 other |
| [Live](../../packages/live/docs/flows/README.md) | [Subscribe to pokes](../../packages/live/docs/flows/subscribe-to-pokes.md) | A subscriber reads hub.pokes | 7: 2 refused, 5 other |
| [Live](../../packages/live/docs/flows/README.md) | [Deliver pokes](../../packages/live/docs/flows/deliver-pokes.md) | A reader hands a batch to a pokes stream | 7: 7 other |
| [Live](../../packages/live/docs/flows/README.md) | [Serve a stream over server-sent events](../../packages/live/docs/flows/serve-over-sse.md) | A host serves a stream over SSE | 8: 1 refused, 7 other |
| [Live](../../packages/live/docs/flows/README.md) | [Serve a stream over a WebSocket](../../packages/live/docs/flows/serve-over-websocket.md) | A host serves a stream over a socket | 8: 1 refused, 7 other |
| [Live](../../packages/live/docs/flows/README.md) | [Close the live hub](../../packages/live/docs/flows/close-the-live-hub.md) | The runtime closes the live hub | 3: 3 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Answer a GraphQL request](../../packages/transport-graphql/docs/flows/answer-a-graphql-request.md) | A client calls the GraphQL path | 6: 2 ok, 3 refused, 1 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Read a GraphQL request body](../../packages/transport-graphql/docs/flows/read-a-graphql-request-body.md) | A POST reaches the body step | 6: 5 refused, 1 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Read the parameters of a request](../../packages/transport-graphql/docs/flows/read-the-parameters-of-a-request.md) | A parsed body reaches the check | 7: 6 refused, 1 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Check the documents of a request](../../packages/transport-graphql/docs/flows/check-the-documents-of-a-request.md) | The parameters of a request pass | 4: 3 refused, 1 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Measure the selection of a request](../../packages/transport-graphql/docs/flows/measure-the-selection-of-a-request.md) | The query texts of a request parse | 8: 7 refused, 1 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Run a GraphQL operation](../../packages/transport-graphql/docs/flows/run-a-graphql-operation.md) | A checked request reaches execution | 5: 2 ok, 1 refused, 2 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Run a command field](../../packages/transport-graphql/docs/flows/run-a-command-field.md) | A mutation field runs a command | 4: 3 ok, 1 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Resolve a node by id](../../packages/transport-graphql/docs/flows/resolve-a-node-by-id.md) | A query asks for node or nodes | 7: 5 ok, 1 refused, 1 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Stream a subscription](../../packages/transport-graphql/docs/flows/stream-a-subscription.md) | A subscription field runs | 4: 2 ok, 2 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Open a subscription socket](../../packages/transport-graphql/docs/flows/open-a-subscription-socket.md) | A client upgrades to the GraphQL path | 7: 4 refused, 3 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Check a surface for GraphQL](../../packages/transport-graphql/docs/flows/check-a-surface-for-graphql.md) | The host checks an API surface | 5: 1 ok, 4 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Mount the GraphQL endpoint](../../packages/transport-graphql/docs/flows/mount-the-graphql-endpoint.md) | The host mounts the transport | 4: 1 ok, 3 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Read a referenced row](../../packages/transport-graphql/docs/flows/read-a-referenced-row.md) | A reference object is selected | 5: 3 ok, 1 refused, 1 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Read a to-many relation](../../packages/transport-graphql/docs/flows/read-a-to-many-relation.md) | A relation field is selected | 3: 1 ok, 1 refused, 1 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Read one row by id](../../packages/transport-graphql/docs/flows/read-one-row-by-id.md) | A query asks for an entity by id | 4: 2 ok, 1 refused, 1 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Map an answer to GraphQL form](../../packages/transport-graphql/docs/flows/map-an-answer-to-graphql-form.md) | Yoga finishes an execution result | 2: 2 ok |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Size a response](../../packages/transport-graphql/docs/flows/size-a-response.md) | Yoga hands over an answer | 4: 4 ok |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Choose the Accept for Yoga](../../packages/transport-graphql/docs/flows/choose-the-accept-for-yoga.md) | A checked request reaches execution | 3: 3 ok |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Write the schema file](../../packages/transport-graphql/docs/flows/write-the-schema-file.md) | The generator asks for the artifacts | 4: 1 ok, 3 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Coerce a scalar value](../../packages/transport-graphql/docs/flows/coerce-a-scalar-value.md) | A scalar meets a value | 3: 2 ok, 1 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Build the schema of a surface](../../packages/transport-graphql/docs/flows/build-the-schema-of-a-surface.md) | The check builds a schema | 4: 1 ok, 3 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Build an entity type](../../packages/transport-graphql/docs/flows/build-an-entity-type.md) | The build asks for an entity type | 5: 2 ok, 3 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Build the query fields of an action](../../packages/transport-graphql/docs/flows/build-the-query-fields-of-an-action.md) | The build asks for the fields of a query | 4: 4 ok |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Build a mutation field](../../packages/transport-graphql/docs/flows/build-a-mutation-field.md) | The build asks for a mutation field | 2: 2 ok |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Build a subscription field](../../packages/transport-graphql/docs/flows/build-a-subscription-field.md) | The build asks for a subscription field | 3: 1 ok, 2 other |
| [GraphQL transport](../../packages/transport-graphql/docs/flows/README.md) | [Close the endpoint](../../packages/transport-graphql/docs/flows/close-the-endpoint.md) | The host closes the endpoint | 2: 2 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Open an action call](../concepts/open-an-action-call.md) | An HTTP request reaches the host | 8: 7 refused, 1 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Route the request](../concepts/route-the-request.md) | The opened session receives the request | 8: 1 ok, 6 refused, 1 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Choose the protocol endpoint](../concepts/choose-the-protocol-endpoint.md) | A path under the protocol base | 4: 3 refused, 1 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Upgrade to a WebSocket](../concepts/upgrade-to-a-websocket.md) | An upgrade passes the origin check | 7: 1 ok, 6 refused |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Answer a batch request](../concepts/answer-a-batch-request.md) | A caller posts to /batch | 4: 1 ok, 3 refused |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Answer a subscribe request](../concepts/answer-a-subscribe-request.md) | A caller asks to subscribe | 4: 3 refused, 1 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Answer a surface or capabilities request](../concepts/answer-a-surface-or-capabilities-request.md) | A caller asks for the surface | 4: 3 ok, 1 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Read the invoke request](../concepts/read-the-invoke-request.md) | A caller posts an invoke request | 8: 7 refused, 1 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Handle a request at the host](../../packages/transport-http/docs/flows/handle-a-request-at-the-host.md) | A client sends a request | 5: 1 ok, 2 refused, 2 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Answer a readiness probe](../../packages/transport-http/docs/flows/answer-a-readiness-probe.md) | A client asks GET /_keelwerk/ready | 2: 1 ok, 1 refused |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Check the origin of a request](../../packages/transport-http/docs/flows/check-the-origin-of-a-request.md) | A request reaches the origin check | 5: 2 refused, 3 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Read a request body within its limits](../../packages/transport-http/docs/flows/read-a-request-body-within-its-limits.md) | A request with a body is read | 6: 2 ok, 4 refused |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Add a mount](../../packages/transport-http/docs/flows/add-a-mount.md) | A transport calls host.route | 4: 1 ok, 3 refused |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Hold a stream slot for a route](../../packages/transport-http/docs/flows/hold-a-stream-slot-for-a-route.md) | A route counted as a stream is served | 8: 4 ok, 3 refused, 1 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [End a stream the host serves](../../packages/transport-http/docs/flows/end-a-stream-the-host-serves.md) | The host holds a wrapped stream body | 8: 2 ok, 1 refused, 5 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Accept a live socket](../../packages/transport-http/docs/flows/accept-a-live-socket.md) | A client upgrades to keelwerk.live.v1 | 5: 1 ok, 4 refused |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Serve a live socket](../../packages/transport-http/docs/flows/serve-a-live-socket.md) | A live socket is accepted | 8: 1 ok, 2 refused, 5 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Start the host](../../packages/transport-http/docs/flows/start-the-host.md) | The runtime starts the host | 4: 2 ok, 2 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Stop the host](../../packages/transport-http/docs/flows/stop-the-host.md) | The runtime stops the host | 2: 2 ok |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Register an upgrade](../../packages/transport-http/docs/flows/register-an-upgrade.md) | A transport calls host.upgrade | 6: 1 ok, 5 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Accept a registered socket](../../packages/transport-http/docs/flows/accept-a-registered-socket.md) | A client upgrades to a registered subprotocol | 3: 1 ok, 2 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Serve a registered socket](../../packages/transport-http/docs/flows/serve-a-registered-socket.md) | A registered socket is accepted | 5: 1 refused, 4 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Open a session on a registered socket](../../packages/transport-http/docs/flows/open-a-session-on-a-registered-socket.md) | A handler calls open with credentials | 4: 1 ok, 1 refused, 2 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Take a slot on a registered socket](../../packages/transport-http/docs/flows/take-a-slot-on-a-registered-socket.md) | A handler asks for a slot | 6: 2 ok, 4 refused |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Open a subscription stream](../../packages/transport-http/docs/flows/open-a-subscription-stream.md) | A client calls subscribe | 8: 1 ok, 7 refused |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Serve a subscription stream](../../packages/transport-http/docs/flows/serve-a-subscription-stream.md) | A subscription stream opens | 7: 2 refused, 5 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Run a server-sent event connection](../../packages/transport-http/docs/flows/run-a-server-sent-event-connection.md) | The carrier uses the connection | 6: 2 ok, 1 refused, 3 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Check the host options](../../packages/transport-http/docs/flows/check-the-host-options.md) | A deployment calls httpHost | 6: 1 ok, 5 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Name the client address of fetch](../../packages/transport-http/docs/flows/name-the-client-address-of-fetch.md) | A caller calls host.fetch | 3: 2 ok, 1 other |
| [HTTP transport](../../packages/transport-http/docs/flows/README.md) | [Read the client address behind a proxy](../../packages/transport-http/docs/flows/read-the-client-address-behind-a-proxy.md) | A request arrives on a socket | 5: 5 ok |
| [oRPC transport](../../packages/transport-orpc/docs/flows/README.md) | [Answer an oRPC request](../../packages/transport-orpc/docs/flows/answer-an-orpc-request.md) | The host routes a request to oRPC | 8: 3 ok, 4 refused, 1 other |
| [oRPC transport](../../packages/transport-orpc/docs/flows/README.md) | [Call a query or command](../../packages/transport-orpc/docs/flows/call-a-query-or-command.md) | A procedure of an action runs | 7: 2 ok, 3 refused, 2 other |
| [oRPC transport](../../packages/transport-orpc/docs/flows/README.md) | [Check the command id of a command](../../packages/transport-orpc/docs/flows/check-the-command-id-of-a-command.md) | A command procedure runs | 3: 2 refused, 1 other |
| [oRPC transport](../../packages/transport-orpc/docs/flows/README.md) | [Open a subscription](../../packages/transport-orpc/docs/flows/open-a-subscription.md) | A procedure of a subscription runs | 7: 2 ok, 2 refused, 3 other |
| [oRPC transport](../../packages/transport-orpc/docs/flows/README.md) | [Map an error to the wire](../../packages/transport-orpc/docs/flows/map-an-error-to-the-wire.md) | An error leaves a procedure or oRPC | 6: 5 refused, 1 other |
| [oRPC transport](../../packages/transport-orpc/docs/flows/README.md) | [Mount the oRPC transport](../../packages/transport-orpc/docs/flows/mount-the-orpc-transport.md) | The host mounts the oRPC transport | 5: 5 other |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Serve a request](../../packages/transport-rest/docs/flows/serve-a-request.md) | The host routes a request here | 5: 1 ok, 2 refused, 2 other |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Serve a meta page](../../packages/transport-rest/docs/flows/serve-a-meta-page.md) | A GET reaches a page of the mount | 6: 3 ok, 3 refused |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Serve an action route](../../packages/transport-rest/docs/flows/serve-an-action-route.md) | A request matches an action route | 7: 2 ok, 3 refused, 2 other |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Decode a request](../../packages/transport-rest/docs/flows/decode-a-request.md) | A route needs its input | 7: 6 refused, 1 other |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Read a JSON body](../../packages/transport-rest/docs/flows/read-a-json-body.md) | A route reads its body | 6: 4 refused, 2 other |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Encode an answer](../../packages/transport-rest/docs/flows/encode-an-answer.md) | An invoked action succeeded | 5: 5 ok |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Answer with a response hint](../../packages/transport-rest/docs/flows/answer-with-a-response-hint.md) | An action has a response hint | 5: 3 ok, 2 refused |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Answer with a row](../../packages/transport-rest/docs/flows/answer-with-a-row.md) | A row action succeeded | 5: 3 ok, 2 refused |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Answer with a problem](../../packages/transport-rest/docs/flows/answer-with-a-problem.md) | A part raises an error | 5: 3 refused, 2 other |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Serve a subscription](../../packages/transport-rest/docs/flows/serve-a-subscription.md) | A request reaches a subscription route | 7: 1 ok, 4 refused, 2 other |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Mount the REST transport](../../packages/transport-rest/docs/flows/mount-the-rest-transport.md) | The runtime mounts the REST module | 3: 1 ok, 2 other |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Check a surface for REST](../../packages/transport-rest/docs/flows/check-a-surface-for-rest.md) | A caller checks a surface | 8: 1 ok, 7 other |
| [REST transport](../../packages/transport-rest/docs/flows/README.md) | [Emit an OpenAPI document](../../packages/transport-rest/docs/flows/emit-an-openapi-document.md) | A caller emits a document | 3: 1 ok, 2 other |
| [tRPC transport](../../packages/transport-trpc/docs/flows/README.md) | [Answer a tRPC request](../../packages/transport-trpc/docs/flows/answer-a-trpc-request.md) | The host routes a request to tRPC | 4: 2 ok, 2 other |
| [tRPC transport](../../packages/transport-trpc/docs/flows/README.md) | [Gate a tRPC request](../../packages/transport-trpc/docs/flows/gate-a-trpc-request.md) | A request reaches the tRPC route | 8: 6 refused, 2 other |
| [tRPC transport](../../packages/transport-trpc/docs/flows/README.md) | [Call a query or command](../../packages/transport-trpc/docs/flows/call-a-query-or-command.md) | A procedure of a query or command runs | 7: 2 ok, 2 refused, 3 other |
| [tRPC transport](../../packages/transport-trpc/docs/flows/README.md) | [Check the command id of a command](../../packages/transport-trpc/docs/flows/check-the-command-id-of-a-command.md) | A command procedure reads its command id | 3: 2 refused, 1 other |
| [tRPC transport](../../packages/transport-trpc/docs/flows/README.md) | [Stream a subscription](../../packages/transport-trpc/docs/flows/stream-a-subscription.md) | A procedure of a subscription runs | 5: 1 ok, 1 refused, 3 other |
| [tRPC transport](../../packages/transport-trpc/docs/flows/README.md) | [Open a tRPC WebSocket](../../packages/transport-trpc/docs/flows/open-a-trpc-websocket.md) | A client upgrades a socket on the tRPC path | 6: 1 refused, 5 other |
| [tRPC transport](../../packages/transport-trpc/docs/flows/README.md) | [Receive a socket message](../../packages/transport-trpc/docs/flows/receive-a-socket-message.md) | A text message reaches the socket | 3: 2 refused, 1 other |
| [tRPC transport](../../packages/transport-trpc/docs/flows/README.md) | [Admit a socket call](../../packages/transport-trpc/docs/flows/admit-a-socket-call.md) | A call runs on a tRPC socket | 5: 4 refused, 1 other |
| [tRPC transport](../../packages/transport-trpc/docs/flows/README.md) | [Check a surface for tRPC](../../packages/transport-trpc/docs/flows/check-a-surface-for-trpc.md) | A surface is checked for tRPC | 5: 1 ok, 4 other |
| [Accounts module](../../packages/module-accounts/docs/flows/README.md) | [Register a profile](../../packages/module-accounts/docs/flows/register-a-profile.md) | A caller invokes accounts.register | 5: 1 ok, 3 refused, 1 other |
| [Accounts module](../../packages/module-accounts/docs/flows/README.md) | [List sign-in methods](../../packages/module-accounts/docs/flows/list-sign-in-methods.md) | A person calls accounts.identities | 6: 2 ok, 3 refused, 1 other |
| [Accounts module](../../packages/module-accounts/docs/flows/README.md) | [Search profiles](../../packages/module-accounts/docs/flows/search-profiles.md) | A caller invokes accounts.profile.search | 5: 2 ok, 2 refused, 1 other |
| [Accounts module](../../packages/module-accounts/docs/flows/README.md) | [Deactivate a profile](../../packages/module-accounts/docs/flows/deactivate-a-profile.md) | A caller invokes accounts.profile.deactivate | 5: 1 ok, 3 refused, 1 other |
| [Accounts module](../../packages/module-accounts/docs/flows/README.md) | [Change a profile](../../packages/module-accounts/docs/flows/change-a-profile.md) | A caller writes a profile row | 5: 1 ok, 3 refused, 1 other |
| [Accounts module](../../packages/module-accounts/docs/flows/README.md) | [Refuse a deactivated person](../../packages/module-accounts/docs/flows/refuse-a-deactivated-person.md) | A request carries a person's credentials | 3: 2 refused, 1 other |
| [API keys module](../../packages/module-api-keys/docs/flows/README.md) | [Create a key](../../packages/module-api-keys/docs/flows/create-a-key.md) | A person calls api-keys.create | 8: 1 ok, 6 refused, 1 other |
| [API keys module](../../packages/module-api-keys/docs/flows/README.md) | [Present a key](../../packages/module-api-keys/docs/flows/present-a-key.md) | A request carries an API key | 6: 3 refused, 3 other |
| [API keys module](../../packages/module-api-keys/docs/flows/README.md) | [Re-check a stored key](../../packages/module-api-keys/docs/flows/re-check-a-stored-key.md) | A job, ticket or stream check | 7: 1 ok, 4 refused, 2 other |
| [API keys module](../../packages/module-api-keys/docs/flows/README.md) | [Revoke a key](../../packages/module-api-keys/docs/flows/revoke-a-key.md) | A caller invokes api-keys.key.revoke | 5: 1 ok, 3 refused, 1 other |
| [API keys module](../../packages/module-api-keys/docs/flows/README.md) | [Revoke keys on deactivation](../../packages/module-api-keys/docs/flows/revoke-keys-on-deactivation.md) | A profile is deactivated | 4: 1 ok, 3 other |
| [API keys module](../../packages/module-api-keys/docs/flows/README.md) | [Record last use and re-pin](../../packages/module-api-keys/docs/flows/record-last-use-and-re-pin.md) | A caller runs a timer command | 6: 2 ok, 1 refused, 3 other |
| [API keys module](../../packages/module-api-keys/docs/flows/README.md) | [Use a read-only key](../../packages/module-api-keys/docs/flows/use-a-read-only-key.md) | A read-only key makes a call | 5: 3 ok, 1 refused, 1 other |
| [API keys module](../../packages/module-api-keys/docs/flows/README.md) | [List and read keys](../../packages/module-api-keys/docs/flows/list-and-read-keys.md) | A person calls api-keys.key.query or api-keys.key.get | 6: 4 ok, 1 refused, 1 other |
| [Audit module](../../packages/module-audit/docs/flows/README.md) | [Record an event](../../packages/module-audit/docs/flows/record-an-event.md) | An event is committed | 6: 3 ok, 3 other |
| [Audit module](../../packages/module-audit/docs/flows/README.md) | [Read audit entries](../../packages/module-audit/docs/flows/read-audit-entries.md) | A caller calls audit.entry.query or get | 4: 1 ok, 2 refused, 1 other |
| [Audit module](../../packages/module-audit/docs/flows/README.md) | [Refuse a write to an entry](../../packages/module-audit/docs/flows/refuse-a-write-to-an-entry.md) | A caller calls audit.entry.create | 2: 1 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Sign up](../../packages/module-auth/docs/flows/sign-up.md) | A visitor calls auth.signUp | 5: 1 ok, 3 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Log in](../../packages/module-auth/docs/flows/log-in.md) | A person calls auth.login | 4: 1 ok, 2 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Resolve a session](../../packages/module-auth/docs/flows/resolve-a-session.md) | A request reaches the session resolver | 5: 1 refused, 4 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Change a password](../../packages/module-auth/docs/flows/change-a-password.md) | A person calls accounts.profile.changePassword | 8: 1 ok, 6 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Request a password reset](../../packages/module-auth/docs/flows/request-a-password-reset.md) | A visitor calls auth.requestPasswordReset | 2: 1 ok, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Deliver a password reset](../../packages/module-auth/docs/flows/deliver-a-password-reset.md) | A timer runs auth.deliverPasswordReset | 5: 1 ok, 1 refused, 3 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Reset a password](../../packages/module-auth/docs/flows/reset-a-password.md) | A visitor calls auth.resetPassword | 4: 1 ok, 2 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Sign in with a passkey](../../packages/module-auth/docs/flows/sign-in-with-a-passkey.md) | A visitor calls auth.signInWithPasskey | 6: 1 ok, 4 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Start a passkey registration](../../packages/module-auth/docs/flows/start-a-passkey-registration.md) | A person calls auth.startPasskeyRegistration | 6: 1 ok, 4 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Finish a passkey registration](../../packages/module-auth/docs/flows/finish-a-passkey-registration.md) | A person calls auth.finishPasskeyRegistration | 6: 1 ok, 4 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Issue a passkey link](../../packages/module-auth/docs/flows/issue-a-passkey-link.md) | An operator calls auth.issuePasskeyLink | 5: 1 ok, 3 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Finish a link registration](../../packages/module-auth/docs/flows/finish-a-link-registration.md) | A visitor calls auth.finishLinkRegistration | 6: 1 ok, 4 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Remove a passkey](../../packages/module-auth/docs/flows/remove-a-passkey.md) | A person calls auth.credential.revoke | 6: 1 ok, 4 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Revoke sessions on deactivation](../../packages/module-auth/docs/flows/revoke-sessions-on-deactivation.md) | A profile is deactivated | 1: 1 ok |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Log out](../../packages/module-auth/docs/flows/log-out.md) | A person calls auth.logout | 3: 1 ok, 1 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Reauthenticate](../../packages/module-auth/docs/flows/reauthenticate.md) | A person calls auth.reauthenticate | 4: 1 ok, 2 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Extend a session](../../packages/module-auth/docs/flows/extend-a-session.md) | A timer runs auth.extendSession | 7: 1 ok, 1 refused, 5 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Issue a reset link](../../packages/module-auth/docs/flows/issue-a-reset-link.md) | An operator calls auth.issueResetLink | 5: 1 ok, 3 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Start a passkey sign-in](../../packages/module-auth/docs/flows/start-a-passkey-sign-in.md) | A visitor calls auth.startPasskeySignIn | 3: 1 ok, 1 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Start a link registration](../../packages/module-auth/docs/flows/start-a-link-registration.md) | A visitor calls auth.startLinkRegistration | 5: 1 ok, 3 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Check a passkey link](../../packages/module-auth/docs/flows/check-a-passkey-link.md) | A visitor calls auth.checkPasskeyLink | 3: 1 ok, 1 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Set a relying party](../../packages/module-auth/docs/flows/set-a-relying-party.md) | An operator calls auth.setRelyingParty | 5: 1 ok, 3 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [List passkeys](../../packages/module-auth/docs/flows/list-passkeys.md) | A person calls auth.listPasskeys | 3: 1 ok, 1 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Ask who is calling](../../packages/module-auth/docs/flows/ask-who-is-calling.md) | A person calls auth.whoami | 4: 2 ok, 1 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Rename a passkey](../../packages/module-auth/docs/flows/rename-a-passkey.md) | A person calls auth.credential.rename | 5: 1 ok, 3 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Revoke a session](../../packages/module-auth/docs/flows/revoke-a-session.md) | A person calls auth.session.revoke | 5: 2 ok, 2 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Revoke sessions](../../packages/module-auth/docs/flows/revoke-sessions.md) | A timer runs auth.revokeSessions | 4: 2 ok, 1 refused, 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Register a profile](../../packages/module-auth/docs/flows/register-a-profile.md) | A sign-up stores a credential | 3: 1 refused, 2 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Link a profile](../../packages/module-auth/docs/flows/link-a-profile.md) | A sign-up creates a profile | 4: 1 refused, 3 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Link a passkey profile](../../packages/module-auth/docs/flows/link-a-passkey-profile.md) | A passkey credential is created | 4: 4 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Record a login](../../packages/module-auth/docs/flows/record-a-login.md) | A credential records a login | 4: 4 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Sync an identifier](../../packages/module-auth/docs/flows/sync-an-identifier.md) | A profile changes its address | 3: 1 refused, 2 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Stream session events](../../packages/module-auth/docs/flows/stream-session-events.md) | A person calls auth.sessionEvents | 5: 1 refused, 4 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Limit attempts](../../packages/module-auth/docs/flows/limit-attempts.md) | An action call is admitted | 2: 2 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Resolve a session from a reference](../../packages/module-auth/docs/flows/resolve-a-session-from-a-reference.md) | A job holds a session reference | 3: 3 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [List sign-in methods](../../packages/module-auth/docs/flows/list-sign-in-methods.md) | Accounts asks for a profile's methods | 1: 1 other |
| [Auth module](../../packages/module-auth/docs/flows/README.md) | [Reach auth data for an erasure](../../packages/module-auth/docs/flows/reach-auth-data-for-an-erasure.md) | An erasure asks auth for data | 1: 1 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Accept an invitation](../../packages/module-members/docs/flows/accept-an-invitation.md) | A person calls members.invitation.accept | 7: 1 ok, 4 refused, 2 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Check an invitation token](../../packages/module-members/docs/flows/check-an-invitation-token.md) | Accept checks the token | 4: 3 refused, 1 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Invite a person](../../packages/module-members/docs/flows/invite-a-person.md) | A person calls members.invitation.invite | 7: 2 ok, 4 refused, 1 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Invite the first owner](../../packages/module-members/docs/flows/invite-the-first-owner.md) | An operator calls members.invitation.createOwner | 6: 2 ok, 3 refused, 1 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Change a role](../../packages/module-members/docs/flows/change-a-role.md) | A person calls members.membership.changeRole | 7: 2 ok, 4 refused, 1 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Remove a member](../../packages/module-members/docs/flows/remove-a-member.md) | A person calls members.membership.removeMember | 6: 1 ok, 4 refused, 1 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Transfer ownership](../../packages/module-members/docs/flows/transfer-ownership.md) | A person calls members.membership.transferOwnership | 7: 1 ok, 5 refused, 1 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Withdraw an invitation](../../packages/module-members/docs/flows/withdraw-an-invitation.md) | A person calls members.invitation.update | 4: 1 ok, 2 refused, 1 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Expire an invitation](../../packages/module-members/docs/flows/expire-an-invitation.md) | A timer runs members.expireInvitation | 5: 2 ok, 1 refused, 2 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Settle an ended invitation](../../packages/module-members/docs/flows/settle-an-ended-invitation.md) | An invitation event is committed | 4: 4 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Enrich a principal with its role](../../packages/module-members/docs/flows/enrich-a-principal-with-its-role.md) | A session opens or revalidates | 3: 3 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Find invitations of an erased person](../../packages/module-members/docs/flows/find-invitations-of-an-erased-person.md) | The erasure step asks members.invitations | 2: 2 other |
| [Members module](../../packages/module-members/docs/flows/README.md) | [Update or archive a membership](../../packages/module-members/docs/flows/update-or-archive-a-membership.md) | A caller calls members.membership.update | 2: 1 refused, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Show the migration plan](../../packages/cli/docs/flows/show-the-migration-plan.md) | A developer runs db plan | 3: 2 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Write the next migration file](../../packages/cli/docs/flows/write-the-next-migration-file.md) | A developer runs db generate | 4: 2 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Check migrations against snapshots](../../packages/cli/docs/flows/check-migrations-against-snapshots.md) | A developer runs db check | 3: 2 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Open the deployment](../../packages/cli/docs/flows/open-the-deployment.md) | A deployment command starts | 8: 5 refused, 3 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Apply migrations](../../packages/cli/docs/flows/apply-migrations.md) | A developer runs db apply | 4: 2 ok, 1 refused, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Show migration status](../../packages/cli/docs/flows/show-migration-status.md) | A developer runs db status | 2: 2 ok |
| [CLI](../../packages/cli/docs/flows/README.md) | [Verify ledger anchors](../../packages/cli/docs/flows/verify-ledger-anchors.md) | A developer runs db verify | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Generate artefacts](../../packages/cli/docs/flows/generate-artefacts.md) | A developer runs generate | 5: 2 ok, 3 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Build the project](../../packages/cli/docs/flows/build-the-project.md) | A developer runs build | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Run the project in development](../../packages/cli/docs/flows/run-the-project-in-development.md) | A developer runs dev | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Check the project](../../packages/cli/docs/flows/check-the-project.md) | A developer runs doctor | 3: 1 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Create a project](../../packages/cli/docs/flows/create-a-project.md) | A developer runs init | 6: 2 ok, 4 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Create a part](../../packages/cli/docs/flows/create-a-part.md) | A developer runs new | 1: 1 ok |
| [CLI](../../packages/cli/docs/flows/README.md) | [Prepare a scaffold request](../../packages/cli/docs/flows/prepare-a-scaffold-request.md) | The new command starts | 8: 8 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Plan and write the files of a part](../../packages/cli/docs/flows/plan-and-write-the-files-of-a-part.md) | A scaffold request is ready | 4: 2 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Print a completion script](../../packages/cli/docs/flows/print-a-completion-script.md) | A developer runs completion | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Call an action](../../packages/cli/docs/flows/call-an-action.md) | A caller runs call with a reference | 4: 2 ok, 1 refused, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Check the flags of a call](../../packages/cli/docs/flows/check-the-flags-of-a-call.md) | The call command starts | 4: 4 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Assemble the input of a call](../../packages/cli/docs/flows/assemble-the-input-of-a-call.md) | The call command has its flags | 4: 4 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Follow a subscription](../../packages/cli/docs/flows/follow-a-subscription.md) | A subscription action is called | 3: 2 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Wait for a receipt](../../packages/cli/docs/flows/wait-for-a-receipt.md) | A call has --wait and a receipt | 6: 1 ok, 3 refused, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Wait for effects](../../packages/cli/docs/flows/wait-for-effects.md) | A call has --wait-effects | 8: 2 ok, 4 refused, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Run the command line](../../packages/cli/docs/flows/run-the-command-line.md) | A person runs the keelwerk binary | 4: 2 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Sign in](../../packages/cli/docs/flows/sign-in.md) | A person runs login | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Sign in with a login action](../../packages/cli/docs/flows/sign-in-with-a-login-action.md) | The login command has no --token | 7: 1 ok, 1 refused, 5 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Sign in with a pasted token](../../packages/cli/docs/flows/sign-in-with-a-pasted-token.md) | The login command has --token | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Sign out](../../packages/cli/docs/flows/sign-out.md) | A person runs logout | 3: 2 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Add a profile](../../packages/cli/docs/flows/add-a-profile.md) | A person runs profile add | 5: 2 ok, 3 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Show a profile](../../packages/cli/docs/flows/show-a-profile.md) | A person runs profile show | 3: 1 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Use a profile](../../packages/cli/docs/flows/use-a-profile.md) | A person runs profile use | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Remove a profile](../../packages/cli/docs/flows/remove-a-profile.md) | A person runs profile remove | 3: 2 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Start the server](../../packages/cli/docs/flows/start-the-server.md) | An operator runs start | 4: 1 ok, 1 refused, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Manage operator tokens](../../packages/cli/docs/flows/manage-operator-tokens.md) | An operator runs operator token | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Create a backend](../../packages/cli/docs/flows/create-a-backend.md) | An operator runs backend create | 3: 1 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [List backends](../../packages/cli/docs/flows/list-backends.md) | An operator runs backend list | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Create a tenant](../../packages/cli/docs/flows/create-a-tenant.md) | An operator runs tenant create | 4: 1 ok, 3 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Enter a tenant](../../packages/cli/docs/flows/enter-a-tenant.md) | An operator runs tenant enter | 5: 1 ok, 4 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [List tenants](../../packages/cli/docs/flows/list-tenants.md) | An operator runs tenant list | 3: 1 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Compare API surfaces](../../packages/cli/docs/flows/compare-api-surfaces.md) | A developer runs surface diff | 4: 1 ok, 3 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Cut an API version](../../packages/cli/docs/flows/cut-an-api-version.md) | A developer runs surface version new | 5: 1 ok, 4 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Retire an API version](../../packages/cli/docs/flows/retire-an-api-version.md) | An operator runs surface retire | 3: 1 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Show API usage](../../packages/cli/docs/flows/show-api-usage.md) | An operator runs surface usage | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Pause a queue](../../packages/cli/docs/flows/pause-a-queue.md) | An operator runs jobs pause | 4: 1 ok, 3 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Resume a queue](../../packages/cli/docs/flows/resume-a-queue.md) | An operator runs jobs resume | 3: 1 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Replay a dead letter](../../packages/cli/docs/flows/replay-a-dead-letter.md) | An operator runs jobs replay | 3: 1 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Discard a dead letter](../../packages/cli/docs/flows/discard-a-dead-letter.md) | An operator runs jobs discard | 3: 1 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [List consumers](../../packages/cli/docs/flows/list-consumers.md) | An operator runs consumers list | 3: 1 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Unpark a stream](../../packages/cli/docs/flows/unpark-a-stream.md) | An operator runs consumers unpark | 4: 1 ok, 3 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Inspect the queues](../../packages/cli/docs/flows/inspect-the-queues.md) | An operator inspects the queues | 5: 2 ok, 3 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Explain a decision](../../packages/cli/docs/flows/explain-a-decision.md) | A developer runs explain | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Check a redecide request](../../packages/cli/docs/flows/check-a-redecide-request.md) | The explain command has --redecide | 4: 4 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Check an explain request](../../packages/cli/docs/flows/check-an-explain-request.md) | The explain command has no --redecide | 6: 6 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Introspect an app](../../packages/cli/docs/flows/introspect-an-app.md) | A developer runs introspect | 3: 1 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [List profiles](../../packages/cli/docs/flows/list-profiles.md) | A person runs profile list | 2: 1 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Resolve the profile](../../packages/cli/docs/flows/resolve-the-profile.md) | A command needs a connection | 8: 5 ok, 3 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Open a connection](../../packages/cli/docs/flows/open-a-connection.md) | A command needs a link | 7: 4 ok, 3 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Open the project connection](../../packages/cli/docs/flows/open-the-project-connection.md) | A command runs in a project | 7: 2 ok, 1 refused, 4 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Look up a backend id](../../packages/cli/docs/flows/look-up-a-backend-id.md) | A command has a backend reference | 4: 2 ok, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Load the surface](../../packages/cli/docs/flows/load-the-surface.md) | A command needs the surface | 5: 4 ok, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Retry an unreachable request](../../packages/cli/docs/flows/retry-an-unreachable-request.md) | A request is sent | 4: 1 ok, 1 refused, 2 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Send a request over a link](../../packages/cli/docs/flows/send-a-request-over-a-link.md) | A command sends an invoke request | 5: 1 ok, 3 refused, 1 other |
| [CLI](../../packages/cli/docs/flows/README.md) | [Run the layout pass](../../packages/cli/docs/flows/run-the-layout-pass.md) | Doctor runs the layout pass | 2: 2 ok |
| [CLI](../../packages/cli/docs/flows/README.md) | [Boot an app](../../packages/cli/docs/flows/boot-an-app.md) | A process starts a deployment | 2: 1 ok, 1 other |
| [Client](../../packages/client/docs/flows/README.md) | [Create a client](../../packages/client/docs/flows/create-a-client.md) | A caller calls createRemoteClient | 5: 1 ok, 4 other |
| [Client](../../packages/client/docs/flows/README.md) | [Call an action](../../packages/client/docs/flows/call-an-action.md) | A caller calls invoke or attempt | 1: 1 ok |
| [Client](../../packages/client/docs/flows/README.md) | [Send a call and read its answer](../../packages/client/docs/flows/send-a-call-and-read-its-answer.md) | A caller calls an action | 7: 6 refused, 1 other |
| [Client](../../packages/client/docs/flows/README.md) | [Wait for the effects of a command](../../packages/client/docs/flows/wait-for-the-effects-of-a-command.md) | A call asks to wait for its command's effects | 4: 1 ok, 2 refused, 1 other |
| [Client](../../packages/client/docs/flows/README.md) | [Load the surface](../../packages/client/docs/flows/load-the-surface.md) | A caller calls surface, or a call needs the surface | 4: 1 ok, 3 refused |
| [Client](../../packages/client/docs/flows/README.md) | [Wait for effects by id](../../packages/client/docs/flows/wait-for-effects-by-id.md) | A caller calls waitForEffects with effect ids | 5: 2 ok, 1 refused, 2 other |
| [Client](../../packages/client/docs/flows/README.md) | [Subscribe to a stream](../../packages/client/docs/flows/subscribe-to-a-stream.md) | A caller starts iterating client.subscribe | 7: 6 refused, 1 other |
| [Client](../../packages/client/docs/flows/README.md) | [Subscribe over server-sent events](../../packages/client/docs/flows/subscribe-over-server-sent-events.md) | A subscription opens a connection | 6: 5 refused, 1 other |
| [Client](../../packages/client/docs/flows/README.md) | [Read server-sent events](../../packages/client/docs/flows/read-server-sent-events.md) | An event stream is open | 5: 3 refused, 2 other |
| [Client](../../packages/client/docs/flows/README.md) | [Subscribe over a WebSocket](../../packages/client/docs/flows/subscribe-over-a-websocket.md) | A subscription opens a socket | 4: 2 refused, 2 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Start a test runtime](../../packages/testing/docs/flows/start-a-test-runtime.md) | A test calls startTestRuntime | 8: 1 ok, 1 refused, 6 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Create a local client](../../packages/testing/docs/flows/create-a-local-client.md) | A test calls createLocalClient | 2: 1 ok, 1 refused |
| [Testing](../../packages/testing/docs/flows/README.md) | [Call an action in a test](../../packages/testing/docs/flows/call-an-action-in-a-test.md) | A test calls client.invoke or client.attempt | 3: 1 ok, 1 refused, 1 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Run an action in memory](../../packages/testing/docs/flows/run-an-action-in-memory.md) | A test calls runInMemory | 3: 1 ok, 2 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Dump a database](../../packages/testing/docs/flows/dump-a-database.md) | A test calls dumpDatabase | 2: 1 ok, 1 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Check a recorded command](../../packages/testing/docs/flows/check-a-recorded-command.md) | A test calls expectReproduces | 2: 1 ok, 1 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Find a tenant address](../../packages/testing/docs/flows/find-a-tenant-address.md) | A check calls tenantAddress | 2: 1 ok, 1 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Find plaintext in a dump](../../packages/testing/docs/flows/find-plaintext-in-a-dump.md) | A test calls findPlaintext | 2: 2 ok |
| [Testing](../../packages/testing/docs/flows/README.md) | [Resolve a test secret](../../packages/testing/docs/flows/resolve-a-test-secret.md) | The runtime resolves a secret | 2: 2 ok |
| [Testing](../../packages/testing/docs/flows/README.md) | [Create a durable PGlite adapter](../../packages/testing/docs/flows/create-a-durable-pglite-adapter.md) | A test calls durablePgliteFactory create | 2: 1 ok, 1 refused |
| [Testing](../../packages/testing/docs/flows/README.md) | [Drive a command with answers](../../packages/testing/docs/flows/drive-a-command-with-answers.md) | A test calls drive and then returns | 8: 1 ok, 7 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Drive a command to a failure](../../packages/testing/docs/flows/drive-a-command-to-a-failure.md) | A test calls drive and then throws | 4: 1 ok, 3 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Expect a call to be allowed](../../packages/testing/docs/flows/expect-a-call-allowed.md) | A test calls expectAllowed with a call | 4: 2 ok, 2 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Expect a call to be denied](../../packages/testing/docs/flows/expect-a-call-denied.md) | A test calls expectDenied with a call | 5: 1 ok, 4 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Settle reactions](../../packages/testing/docs/flows/settle-reactions.md) | A test calls settleReactions | 3: 1 ok, 2 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Start a PostgreSQL container](../../packages/testing/docs/flows/start-a-postgresql-container.md) | A test calls startPostgres | 4: 1 ok, 3 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Stop a PostgreSQL container](../../packages/testing/docs/flows/stop-a-postgresql-container.md) | A test calls stop on the container | 5: 1 ok, 4 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Restart a PostgreSQL server](../../packages/testing/docs/flows/restart-a-postgresql-server.md) | A test calls stopServer and startServer | 4: 1 ok, 3 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Guard client connections](../../packages/testing/docs/flows/guard-client-connections.md) | A setup file calls guardClientConnections | 4: 1 ok, 3 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Declare deadlocks](../../packages/testing/docs/flows/declare-deadlocks.md) | A test case calls declareDeadlocks | 2: 1 ok, 1 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Run the adapter conformance suites](../../packages/testing/docs/flows/run-the-adapter-conformance-suites.md) | A test file calls describeAdapterConformance | 8: 1 ok, 7 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Run the transport conformance suites](../../packages/testing/docs/flows/run-the-transport-conformance-suites.md) | A test file calls describeTransportConformance | 2: 1 ok, 1 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Decode an answer](../../packages/testing/docs/flows/decode-an-answer.md) | A codec calls decodeAnswer | 5: 2 ok, 3 other |
| [Testing](../../packages/testing/docs/flows/README.md) | [Send a call to a transport](../../packages/testing/docs/flows/send-a-call-to-a-transport.md) | A case calls sendCall | 2: 1 ok, 1 other |

<!-- table:end -->
