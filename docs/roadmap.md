# Roadmap

<!-- page: template=roadmap/1 head=a1eff492 -->

This page shows what keelwerk holds today and what comes next. Work is cut into milestones. A milestone is a block of work that ends when a set of named tests passes.

<!-- src: docs/internal/roadmap.md:62-64 -->

## Timeline

Built milestones carry their month. Planned milestones follow in order and carry no month. Click a milestone to open the page that shows what it holds.

```mermaid
flowchart LR
  subgraph BUILT["Built"]
    direction LR
    M0["Toolchain and spikes, Oct to Nov 2026"]
    M1["Thin vertical slice, Nov 2026"]
    M2["Execution and live updates, Nov to Dec 2026"]
    M3["First outside app, Dec 2026"]
  end
  subgraph NEXT["Next"]
    direction LR
    M4["Deployment platform"]
    M5["Data breadth"]
    M6["Offline sync"]
    M7["Collaborative fields"]
    M8["Speed and the request inspector"]
  end
  M0 --> M1
  M1 --> M2
  M2 --> M3
  M3 --> M4
  M4 --> M5
  M5 --> M6
  M6 --> M7
  M3 --> M8
  click M1 href "concepts/life-of-an-action-call.md"
  click M2 href "../packages/live/README.md"
  click M3 href "../packages/module-auth/README.md"
  click M5 href "../packages/adapter-postgres/README.md"
  classDef built fill:#009E73,stroke:#009E73,color:#000000
  classDef next fill:#E69F00,stroke:#E69F00,color:#000000
  class M0,M1,M2,M3 built
  class M4,M5,M6,M7,M8 next
```

<!-- src: docs/internal/roadmap.md:64, docs/internal/roadmap.md:156, docs/internal/roadmap.md:321, docs/internal/roadmap.md:403, docs/internal/roadmap.md:460, docs/internal/roadmap.md:647-656 -->

Links of the diagram, as plain lines:

- Thin vertical slice: [Life of an action call](concepts/life-of-an-action-call.md)
- Execution and live updates: [live package](../packages/live/README.md)
- First outside app: [module-auth package](../packages/module-auth/README.md)
- Data breadth: [adapter-postgres package](../packages/adapter-postgres/README.md)

## What each milestone holds

| Milestone | Status | What it holds |
|---|---|---|
| Toolchain and spikes | Built | The repository, its checks and the measured trials the design rests on. |
| Thin vertical slice | Built | The core, the in-memory and PostgreSQL adapters, REST, the accounts and sign-in modules and the CLI, runnable from a fresh checkout. |
| Execution and live updates | Built | Queued work, reactions, subscriptions on every transport, GraphQL, tRPC and oRPC, API keys, members and audit modules. |
| First outside app | Built | An app in its own repository that runs on the packages as an outside developer uses them, with passkey sign-in. |
| Deployment platform | Next | A second app that deploys and runs other apps, built on the same packages. |
| Speed and the request inspector | Next | Request-time guards in the test suite, and an operator-only inspector for a running app. |
| Data breadth | Next | More storage adapters, other tenant placements, online rebuilds of projections and operator redaction. |
| Offline sync | Next | Clients that change data offline and merge it without losing a change. |
| Collaborative fields | Next | Several clients that edit one rich-text field and converge. |

<!-- src: docs/internal/roadmap.md:64-70, docs/internal/roadmap.md:156-160, docs/internal/roadmap.md:321-326, docs/internal/roadmap.md:403-410, docs/internal/roadmap.md:460-466, docs/internal/roadmap.md:651-656 -->

## Speed and the request inspector

keelwerk measures where a request spends its time and keeps those measurements as guards in its own test suite. A change that adds data units, database round trips or spans to a request fails before it lands. The first changes cut the fixed statements of every data unit on PostgreSQL and prove that several serving processes keep every tenant guarantee. An inspector, off by default and reachable only by the operator, records a running app's requests as OpenTelemetry spans. It shows one request's stages, data units and outcome, a wall-time flame graph of many requests, and a CPU profile on demand. A debugger attaches to a running process without opening a network port. Traces and profiles carry no request inputs or outputs, and they use open formats that a browser's own developer tools can read.

## Today

keelwerk holds the packages listed in the [flows map](flows/README.md): the kernel, two storage packages, the live and events services, five transports, the client, the CLI, the testing package and the modules for accounts, sign-in, API keys, members and audit. Each package page links the flows it runs.

<!-- src: packages/live/src/index.ts:1, packages/transport-graphql/package.json:1, packages/module-audit/package.json:1 -->
