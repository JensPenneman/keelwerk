# Find the session and scope of a call

<!-- page: template=flow-page/1 head=a1eff492 -->

A stage gets the session a call runs under: the one the caller hands over if this invoker made it, else a fresh one with its scope.

<!-- src: packages/core/src/invoker/session-of.ts:9-26, packages/core/src/invoker/session-registry.ts:4-20, packages/core/src/invoker/same-session.ts:3-6, packages/core/src/invoker/stages/target-of.ts:6-21 -->

Reached from: [Create an invoker](create-an-invoker.md), [Admit and check an action call](admit-and-check-an-action-call.md), [Build the live view of a plan](build-the-live-view-of-a-plan.md).

## Diagram

```mermaid
flowchart TD
  START(["A stage needs the session of a call"])
  S1{"Caller handed a session?"}
  S2[["Start the session of a call"]]
  S3{"Session opened?"}
  S4{"This invoker made the session?"}
  S5{"A store is connected for the scope?"}
  S6{"A renewal asks for another session?"}
  S7{"Registered here, same app and scope?"}
  E1(["E1: passed through"])
  E2(["E2: core.internal 500"])
  E3(["E3: core.unavailable 503"])
  E4(["E4: core.internal 500"])
  E5(["E5: ok"])
  START --> S1
  S1 -->|"no"| S2
  S1 -->|"yes"| S4
  S2 --> S3
  S3 -->|"no"| E1
  S3 -->|"yes"| S5
  S4 -->|"no"| E2
  S4 -->|"yes"| S5
  S5 -->|"no"| E3
  S5 -->|"yes"| S6
  S6 -->|"no"| E5
  S6 -->|"yes"| S7
  S7 -->|"no"| E4
  S7 -->|"yes"| E5
  click S2 href "start-the-session-of-a-call.md"
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef err fill:#fde2e1,stroke:#b42318,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START,E1 neutral
  class E5 ok
  class E2,E3,E4 err
  class S2 link
```

Links in the diagram: [Start the session of a call](start-the-session-of-a-call.md).

## Endings

| End | Result | When | The caller receives | Proved by |
|---|---|---|---|---|
| E1 | `passed through` | Opening a session from the carrier fails. | The error of the open, unchanged. | none |
| E2 | `core.internal` | The caller handed a session this invoker did not create. | 500: "The session was not created by this invoker." | none |
| E3 | `core.unavailable` | The scope has no connected store. | 503: "No store is connected for this scope." | none |
| E4 | `core.internal` | A renewal's session is not registered here, or has another app or scope. | 500: "The session is not one this subscription may use." | [create-live-kernel.test.ts](../../packages/core/src/invoker/create-live-kernel.test.ts): "view of a session of another tenant is internal" |
| E5 | `ok` | The session is found, its scope has a store and any renewal is the same session. | The session, with the scope target of the action. | [bind-subscription-session.test.ts](../../packages/core/src/invoker/bind-subscription-session.test.ts): "the fresh session is registered and bound again" |

<!-- src: packages/core/src/invoker/session-of.ts:13-25, packages/core/src/invoker/stages/target-of.ts:13-19, packages/core/src/invoker/create-live-kernel.ts:89-92, packages/core/src/invoker/create-live-kernel.test.ts:86, packages/core/src/invoker/bind-subscription-session.test.ts:52 -->

## Steps

- **S1** An invocation carries a session or none. One transport request or connection opens a session once and reuses it for its calls.
- **S2** Without a session, the invoker opens one from the carrier: it finds the scope, then the principal, then the API version.
- **S3** The scope comes from the deployment's tenant resolvers over a `ScopeLookup`: `hostname(host)`, `backend(id)` and `tenant(id)`. A job's carrier names its scope itself.
- **S4** The invoker keeps every session it opens, with its details, in a registry that holds them weakly. A session it did not make is not in it.
- **S5** A backend-scope action of a tenant session runs in the backend's own store, so it reaches no tenant data. A scope without a connected store is refused.
- **S6** A subscription's session is bound again at every renewal, which opens it anew from the retained carrier.
- **S7** Two sessions are the same session when they have the same app and the same scope.

<!-- src: packages/core/src/invoker/session-of.ts:9-25, packages/core/src/invoker/invoker.ts:9-14, packages/core/src/invoker/stages/resolve-scope.ts:55-84, packages/core/src/invoker/scope-lookup.ts:5-16, packages/core/src/invoker/session-registry.ts:4-20, packages/core/src/invoker/stages/target-of.ts:6-12, packages/core/src/invoker/bind-subscription-session.ts:9-39, packages/core/src/invoker/same-session.ts:3-6, packages/core/src/invoker/open-session.ts:117 -->

## Settings and limits

No setting or fixed limit shapes this flow.

<!-- src: packages/core/src/invoker/session-of.ts:9-26 -->

## Where to go next

- [Start the session of a call](start-the-session-of-a-call.md): how a session opens.
- [Build the live view of a plan](build-the-live-view-of-a-plan.md): the view that checks the same-session rule.
- [Keep a live connection](keep-a-live-connection.md): the hub that renews sessions.
- [Flows](../flows/README.md): every flow of keelwerk.
- [@keelwerk/core](../../packages/core/README.md): what the package adds and how to use it.
