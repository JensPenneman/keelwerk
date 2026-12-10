# Roadmap

What is built, what is under way and what is planned, drawn from one data file that the checks keep honest.

## Timeline

<!-- roadmap:start (written by pnpm docs:roadmap) -->
```mermaid
gantt
  title Roadmap
  dateFormat YYYY-MM-DD
  axisFormat %Y-%m-%d
  section Milestones
  M0 Repository toolchain and spikes :milestone, m0, 2026-11-11, 0d
  M1 Thin vertical slice :milestone, m1, 2026-11-11, 0d
  M2 Execution and live updates due :milestone, m2, 2026-12-26, 0d
  M3 Trail on keelwerk due :milestone, m3, 2026-12-26, 0d
  click m0 href "README.md#m0"
  click m1 href "README.md#m1"
  click m2 href "README.md#m2"
  click m3 href "README.md#m3"
  section Kernel
  @keelwerk/core :milestone, core, 2026-11-11, 0d
  click core href "../../packages/core/README.md"
  section Runtime services
  @keelwerk/events :milestone, events, 2026-11-19, 0d
  @keelwerk/live :milestone, live, 2026-11-19, 0d
  click events href "../../packages/events/README.md"
  click live href "../../packages/live/README.md"
  section Transports
  @keelwerk/transport-graphql :milestone, transport-graphql, 2026-11-19, 0d
  @keelwerk/transport-orpc :milestone, transport-orpc, 2026-11-27, 0d
  @keelwerk/transport-trpc :milestone, transport-trpc, 2026-11-27, 0d
  click transport-graphql href "../../packages/transport-graphql/README.md"
  click transport-orpc href "../../packages/transport-orpc/README.md"
  click transport-trpc href "../../packages/transport-trpc/README.md"
  section Modules
  @keelwerk/module-accounts :milestone, module-accounts, 2026-11-11, 0d
  @keelwerk/module-api-keys :milestone, module-api-keys, 2026-11-19, 0d
  @keelwerk/module-audit :milestone, module-audit, 2026-11-27, 0d
  @keelwerk/module-auth :milestone, module-auth, 2026-11-11, 0d
  @keelwerk/module-members :milestone, module-members, 2026-11-27, 0d
  click module-accounts href "../../packages/module-accounts/README.md"
  click module-api-keys href "../../packages/module-api-keys/README.md"
  click module-audit href "../../packages/module-audit/README.md"
  click module-auth href "../../packages/module-auth/README.md"
  click module-members href "../../packages/module-members/README.md"
  section Clients and tooling
  @keelwerk/biome-config :milestone, biome-config, 2026-11-11, 0d
  click biome-config href "../../packages/biome-config/README.md"
```

Not yet dated:

- M4 The deployment platform (from late January 2027)
- Speed and the request inspector (planned)
- M5 Data breadth (planned)
- M6 Offline sync (planned)
- M7 Collaborative fields (planned)
- The last round (from late January 2027)
<!-- roadmap:end -->

## Milestones

### M0

The repository toolchain and two spikes that proved the type model and the write path before any package was written.

### M1

The smallest end-to-end system: the kernel, the in-memory and PostgreSQL adapters, one transport over REST, the accounts and authentication modules and the command line, closed by the first publish.

### M2

Queued work, reactions and live updates on every transport, the GraphQL, tRPC and oRPC transports, and the shared modules that both platforms need next.

### M3

Trail, a self-hosted location history, has its backend rebuilt on the published packages, as the first application outside this repository.

### M4

The deployment platform Launchway has its control plane rebuilt on the published packages and replaces the hand-wired API of the current installation.

### Speed and the request inspector

This is planned alongside M4. keelwerk measures where a request spends its time and keeps those measurements as guards in its own test suite. A change that adds data units, database round trips or spans to a request fails before it lands. The first changes cut the fixed statements of every data unit on PostgreSQL and prove that several serving processes keep every tenant guarantee. An inspector, off by default and reachable only by the operator, records a running app's requests as OpenTelemetry spans. It shows one request's stages, data units and outcome, a wall-time flame graph of many requests, and a CPU profile on demand. A debugger attaches to a running process without opening a network port. Traces and profiles carry no request inputs or outputs, and they use open formats that a browser's own developer tools can read.

### M5

More storage adapters, other tenant placements, online rebuilds of projections and operator redaction.

### M6

Clients that change data offline and merge it without losing a change.

### M7

Several clients that edit one rich-text field and converge.

### Last round

A last pass over the whole repository to map, simplify and deduplicate before the framework is called finished.
