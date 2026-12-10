# keelwerk

<!-- page: template=product-readme/1 head=a1eff492 -->

keelwerk is a backend framework in TypeScript: you declare modules, and it derives transports, authorization, storage and live updates from them.

<!-- src: packages/core/src/index.ts:199, packages/core/src/index.ts:267, packages/transport-rest/src/module.ts:4 -->

An app is a list of modules, each declaring its entities, the actions on them and the rules that guard them. When the app is defined, keelwerk builds and checks the registry, the sorted list of everything the modules declare. Every call, whatever its transport, passes the same steps: tenant and caller, admission, input check, rules, then the module's own decision. One deployment hosts several backends, each with many tenants.

<!-- src: packages/core/src/dsl/define-app.ts:70-95, packages/core/src/invoker/create-invoker.ts:95-128, packages/core/src/runtime/create-control-path.test.ts:151 -->

## What it gives you

- **Rules on every call**: a deny rule answers 403 with its reason; a call no rule allows is refused.
- **Secrets stay secret**: an API key's secret appears once; no row, event, receipt, job or log line holds it.
- **One declaration, many transports**: one app answers through the invocation protocol and REST from the same declarations.
- **Live updates**: a subscription sees the writes made through every transport of the app.
- **Named job outcomes**: a failed job ends `failed`, or `dead` when it names a dead letter target.
- **Migrations stay fixed**: production refuses to start when an applied migration file has changed.

<!-- src: packages/module-api-keys/test/alone.test.ts:51, packages/core/src/invoker/create-invoker.test.ts:64, packages/core/src/authorization/forbidden-error.ts:18, packages/core/src/invoker/stages/authorize.ts:41-44, packages/module-api-keys/test/secrecy.test.ts:38, packages/testing/test/hosted-transports.test.ts:60, packages/testing/test/hosted-transports.test.ts:81, packages/core/src/worker/job-outcome-of-error.test.ts:70, packages/testing/test/slice-2.test.ts:38 -->

## How a call flows

```mermaid
flowchart LR
  START(["A client sends a call"])
  S1["A transport receives the call"]
  S2["Find the tenant and the caller"]
  S3["Admit the call, check its input"]
  S4["Apply the rules"]
  S5["Run the module's decision"]
  S6["Save rows, events and the answer"]
  S7["The storage adapter commits"]
  E1(["E1: ok 200"])
  START --> S1
  S1 --> S2
  S2 --> S3
  S3 --> S4
  S4 --> S5
  S5 --> S6
  S6 --> S7
  S7 --> E1
  classDef neutral fill:#eeeeee,stroke:#555555,color:#000000
  classDef ok fill:#d8f3dc,stroke:#1b7a3d,color:#000000
  classDef link fill:#e0ecff,stroke:#1d4ed8,color:#000000
  class START neutral
  class E1 ok
```

Every step, and every way a call can end, is on [Life of an action call](docs/concepts/life-of-an-action-call.md).

<!-- src: packages/transport-http/src/serve-request.ts:168-241, packages/core/src/invoker/create-invoker.ts:95-190, packages/adapter-postgres/src/postgres-adapter.ts:119-134, packages/transport-rest/src/create-rest-handler.ts:152 -->

## Features

<!-- table:capability-map page=product-readme (written by pnpm docs:tables) -->

```mermaid
flowchart LR
  subgraph G_KERNEL["Kernel"]
    CORE["Core"]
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
    TRANSPORT_HTTP[["HTTP transport"]]
    TRANSPORT_REST[["REST transport"]]
    TRANSPORT_GRAPHQL[["GraphQL transport"]]
    TRANSPORT_TRPC[["tRPC transport"]]
    TRANSPORT_ORPC[["oRPC transport"]]
  end
  subgraph G_MODULES["Modules"]
    MODULE_ACCOUNTS[["Accounts module"]]
    MODULE_AUTH[["Auth module"]]
    MODULE_API_KEYS[["API keys module"]]
    MODULE_MEMBERS[["Members module"]]
    MODULE_AUDIT[["Audit module"]]
  end
  subgraph G_CLIENTSANDTOOLING["Clients and tooling"]
    CLI[["CLI"]]
    CLIENT[["Client"]]
    TESTING[["Testing"]]
    BIOME_CONFIG[["Biome preset"]]
    TYPE_BUDGETS["Type budgets"]
  end
  click DATA href "packages/data/README.md"
  click ADAPTER_POSTGRES href "packages/adapter-postgres/README.md"
  click EVENTS href "packages/events/README.md"
  click LIVE href "packages/live/README.md"
  click TRANSPORT_HTTP href "packages/transport-http/README.md"
  click TRANSPORT_REST href "packages/transport-rest/README.md"
  click TRANSPORT_GRAPHQL href "packages/transport-graphql/README.md"
  click TRANSPORT_TRPC href "packages/transport-trpc/README.md"
  click TRANSPORT_ORPC href "packages/transport-orpc/README.md"
  click MODULE_ACCOUNTS href "packages/module-accounts/README.md"
  click MODULE_AUTH href "packages/module-auth/README.md"
  click MODULE_API_KEYS href "packages/module-api-keys/README.md"
  click MODULE_MEMBERS href "packages/module-members/README.md"
  click MODULE_AUDIT href "packages/module-audit/README.md"
  click CLI href "packages/cli/README.md"
  click CLIENT href "packages/client/README.md"
  click TESTING href "packages/testing/README.md"
  click BIOME_CONFIG href "packages/biome-config/README.md"
  classDef kernel fill:#0072B2,stroke:#0072B2,color:#ffffff
  classDef storage fill:#E69F00,stroke:#E69F00,color:#000000
  classDef runtimeServices fill:#009E73,stroke:#009E73,color:#000000
  classDef transports fill:#CC79A7,stroke:#CC79A7,color:#000000
  classDef modules fill:#D55E00,stroke:#D55E00,color:#000000
  classDef clientsAndTooling fill:#56B4E9,stroke:#56B4E9,color:#000000
  class CORE kernel
  class DATA,ADAPTER_POSTGRES storage
  class EVENTS,LIVE runtimeServices
  class TRANSPORT_HTTP,TRANSPORT_REST,TRANSPORT_GRAPHQL,TRANSPORT_TRPC,TRANSPORT_ORPC transports
  class MODULE_ACCOUNTS,MODULE_AUTH,MODULE_API_KEYS,MODULE_MEMBERS,MODULE_AUDIT modules
  class CLI,CLIENT,TESTING,BIOME_CONFIG,TYPE_BUDGETS clientsAndTooling
```

<!-- src: packages/data/README.md:1, packages/adapter-postgres/README.md:1, packages/transport-http/README.md:1, packages/transport-rest/README.md:1, packages/cli/README.md:1, packages/client/README.md:1, packages/testing/README.md:1, packages/events/README.md:1, packages/live/README.md:1, packages/transport-graphql/README.md:1, packages/transport-trpc/README.md:1, packages/transport-orpc/README.md:1, packages/module-accounts/README.md:1, packages/module-auth/README.md:1, packages/module-api-keys/README.md:1, packages/module-members/README.md:1, packages/module-audit/README.md:1, packages/biome-config/README.md:1 -->

<!-- table:end -->

Every package in the map is linked in the tables below.

<!-- table:feature-tables page=product-readme (written by pnpm docs:tables) -->

### Kernel

| Package | What it gives you                                                                                                            | Main functions                                                                                 |
| ------- | ---------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| ⬢ Core  | The kernel: the functions a module is written with, the invoker that runs each call, and the storage and runtime under them. | `defineApp`, `defineEntity`, `defineModule`, `defineCommand`, `buildRegistry`, `deriveSurface` |

### Storage

| Package                                                     | What it gives you                                                                                                            | Main functions                                                                                           |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| ■ [Data](packages/data/README.md)                           | The storage layer: in-memory and PGlite adapters, SQL builders, migrations, change feeds and a conformance kit for adapters. | `memoryAdapter`, `applyPending`, `compileCondition`, `fallbackReport`, `pollChangeFeed`, `jobWakeStream` |
| ■ [PostgreSQL adapter](packages/adapter-postgres/README.md) | Runs writes, events and jobs on PostgreSQL, with row-level security and change notices through `pg_notify`.                  | `postgresAdapter`                                                                                        |

### Runtime services

| Package                               | What it gives you                                                                                                 | Main functions                                                            |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| ● [Events](packages/events/README.md) | Event workers: consumers that follow the change feeds, the reaction dispatcher, erasure and retention.            | `consumers`, `reactionDispatcher`, `erasure`, `retention`, `unparkStream` |
| ● [Live](packages/live/README.md)     | Live updates: the pokes subscription, stream tickets, the live hub, and server-sent event and WebSocket carriers. | `createLiveHub`                                                           |

### Transports

| Package                                                     | What it gives you                                                                                                            | Main functions                                                                                |
| ----------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| ◆ [HTTP transport](packages/transport-http/README.md)       | The HTTP host: protocol endpoints under `/_keelwerk`, body and connection limits, and an optional operator socket.           | `httpHost`                                                                                    |
| ◆ [REST transport](packages/transport-rest/README.md)       | A REST API derived from the app's public interface: collection and action routes, an OpenAPI document and problem pages.     | `restTransport`, `createRestAdapter`, `checkRestSurface`, `emitOpenapi`, `openapiArtifact`    |
| ◆ [GraphQL transport](packages/transport-graphql/README.md) | A GraphQL endpoint derived from the app's public interface, with query cost limits and optional WebSocket subscriptions.     | `graphqlTransport`, `createGraphqlAdapter`, `checkGraphqlSurface`, `buildGraphqlSchema`       |
| ◆ [tRPC transport](packages/transport-trpc/README.md)       | A tRPC router derived from the app's public interface, with subscriptions over server-sent events and an optional WebSocket. | `trpcTransport`, `trpcWebSocket`, `buildTrpcRouter`, `createTrpcAdapter`, `keelwerkSuperjson` |
| ◆ [oRPC transport](packages/transport-orpc/README.md)       | An oRPC router derived from the app's public interface, with an OpenAPI document for each API version.                       | `orpcTransport`, `createOrpcAdapter`, `checkOrpcSurface`, `orpcOpenapiDocument`               |

### Modules

| Package                                                 | What it gives you                                                                                                                            | Main functions                                                                                                                                                                             |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| ▲ [Accounts module](packages/module-accounts/README.md) | The directory of people: profiles with a display name and an email, optional self-registration, search and deactivation.                     | `accounts.identities`, `accounts.profile.changes`, `accounts.profile.deactivate`, `accounts.profile.get`, `accounts.profile.query`, `accounts.profile.queryChanges`, and 2 more            |
| ▲ [Auth module](packages/module-auth/README.md)         | Credentials and sessions: password sign-up and login, passkeys, password reset, sessions and revocation.                                     | `accounts.profile.changePassword`, `auth.checkPasskeyLink`, `auth.credential.changes`, `auth.credential.get`, `auth.credential.query`, `auth.credential.queryChanges`, and 29 more         |
| ▲ [API keys module](packages/module-api-keys/README.md) | API keys for people: a signed-in person issues keys that act as them, with read or write scope, an expiry and an optional transport binding. | `api-keys.create`, `api-keys.key.changes`, `api-keys.key.get`, `api-keys.key.query`, `api-keys.key.queryChanges`, `api-keys.key.revoke`                                                    |
| ▲ [Members module](packages/module-members/README.md)   | Memberships, roles and invitations of one tenant, with the roles owner, admin, member and viewer.                                            | `members.invitation.accept`, `members.invitation.changes`, `members.invitation.createOwner`, `members.invitation.get`, `members.invitation.invite`, `members.invitation.query`, and 8 more |
| ▲ [Audit module](packages/module-audit/README.md)       | An append-only audit trail of every event of a tenant, readable by an operator and by a tenant's admin or owner.                             | `audit.entry.changes`, `audit.entry.get`, `audit.entry.query`, `audit.entry.queryChanges`                                                                                                  |

### Clients and tooling

| Package                                           | What it gives you                                                                                                 | Main functions                                                                                   |
| ------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| ✚ [CLI](packages/cli/README.md)                   | The `keelwerk` command: runs projects, calls actions, and manages backends, tenants, migrations and API versions. | `buildActionRoutes`, `flagFor`, `exitCodeFor`                                                    |
| ✚ [Client](packages/client/README.md)             | A client for a deployment, in-process or remote, with retries, live subscriptions and effect settling.            | `createRemoteClient`, `createRetryPolicy`, `resumeFrames`, `settleEffects`, `isReceipt`          |
| ✚ [Testing](packages/testing/README.md)           | A test harness: in-memory apps, rule and replay helpers, PostgreSQL test helpers and conformance suites.          | `createLocalClient`, `runInMemory`, `startTestRuntime`, `drive`, `expectAllowed`, `expectDenied` |
| ✚ [Biome preset](packages/biome-config/README.md) | The Biome preset of keelwerk projects, with 11 plugins for module and part rules.                                 | none                                                                                             |
| ✚ Type budgets                                    | A benchmark that fails when the type work of `defineApp` grows more than 15% above its recorded baseline.         | none                                                                                             |

<!-- src: packages/core/src/index.ts:197-313, packages/data/src/index.ts:1-127, packages/adapter-postgres/src/index.ts:1-4, packages/events/src/index.ts:1-14, packages/live/src/index.ts:2-9, packages/transport-http/src/index.ts:1-9, packages/transport-rest/src/index.ts:1-10, packages/transport-graphql/src/index.ts:1-10, packages/transport-trpc/src/index.ts:1-15, packages/transport-orpc/src/index.ts:1-12, packages/module-accounts/src/module.generated.ts:20-21, packages/module-auth/src/module.generated.ts:84-111, packages/module-api-keys/src/module.generated.ts:18-19, packages/module-members/src/module.generated.ts:27-31, packages/module-audit/src/module.generated.ts:9-13, packages/cli/src/index.ts:1-8, packages/client/src/index.ts:1-23, packages/testing/src/index.ts:1-100, packages/biome-config/package.json:13-14, packages/type-budgets/src/index.ts:1, packages/module-audit/src/entities/entry.ts:56-59, packages/core/src/registry/generated-actions-of.ts:28-31, packages/module-accounts/src/entities/profile.ts:3-17, packages/module-auth/src/entities/credential.ts:56, packages/module-auth/src/entities/session.ts:22, packages/module-auth/src/entities/reset-token.ts:16, packages/module-auth/src/entities/ceremony.ts:18-26, packages/module-auth/src/entities/passkey-link.ts:15-23, packages/module-auth/src/entities/relying-party.ts:12-20, packages/module-members/src/entities/membership.ts:19, packages/module-members/src/entities/invitation.ts:40, packages/module-members/src/actions/expire-invitation.ts:16, packages/module-auth/src/actions/revoke-sessions.ts:17, packages/module-auth/src/actions/deliver-password-reset.ts:25, packages/module-auth/src/actions/revoke-subject.ts:17, packages/module-auth/src/module.generated.ts:149-151 -->

<!-- table:end -->

## Quick start

Install the command line: `pnpm add --global @keelwerk/cli`. Then run `keelwerk init my-app`. It writes the workspace, one module, one app and the deployment `.launchway/deployment.ts`.

```ts
import { postgresAdapter } from '@keelwerk/adapter-postgres';
import { byHeader, defineDeployment, env, secret } from '@keelwerk/core';
import { ledgerFile } from '@keelwerk/core/ledger';
import { schemaPlanner } from '@keelwerk/data';
import { httpHost } from '@keelwerk/transport-http';
import { myApp } from '../apps/my-app/src/app.ts';

const deployment = defineDeployment({
  apps: [myApp],
  infrastructure: [
    postgresAdapter(),
    schemaPlanner(),
    httpHost({
      listen: {
        port: Number(process.env.PORT ?? 3000),
        hostname: process.env.KEELWERK_HOST ?? '127.0.0.1',
      },
    }),
    ledgerFile({ path: process.env.KEELWERK_LEDGER ?? '/var/lib/keelwerk/ledger/ledger.log' }),
  ],
  control: { adapter: 'postgres', url: env('KEELWERK_CONTROL_URL') },
  placements: {
    default: { adapter: 'postgres', url: env('KEELWERK_DATA_URL'), strategy: 'shared-tables' },
  },
  tenantResolution: [byHeader('x-keelwerk-tenant')],
  keys: { masterKey: secret('KEELWERK_MASTER_KEY') },
});

export default deployment;
```

Start it with `cd my-app && pnpm install && pnpm exec keelwerk generate && pnpm exec keelwerk dev`. It runs on a local database and prints `app running at http://127.0.0.1:<port>`.

To work on this repository you need the current Node.js LTS and pnpm 12.23.0 (`npm install -g pnpm@12.23.0`).

Send one request: `curl http://127.0.0.1:<port>/_keelwerk/health` answers 200 without a backend or a tenant.

Before the first call to an action, create a backend and a tenant. Run `keelwerk backend create main --app my-app --placement default`, then `keelwerk tenant create acme --backend main`. A call names the tenant by its `id` in the `x-keelwerk-tenant` header.

<!-- src: packages/cli/src/commands/init/init.ts:17-20, packages/cli/src/commands/init/init.ts:45-47, packages/cli/src/init/plan-init.ts:47-69, packages/cli/src/init/templates/deployment-ts.ts:10-40, packages/cli/src/dev/dev-deployment.ts:25-50, packages/cli/src/dev/status-line.ts:16-17, packages/transport-http/src/create-dispatcher.ts:28-30, packages/transport-http/test/protocol.test.ts:265, packages/cli/src/commands/backend/create.ts:18, packages/cli/src/commands/tenant/create.ts:22, packages/core/src/core-module/actions/tenant/create.ts:28, packages/core/src/invoker/edge/apply-tenant-resolvers.ts:59-72, packages/cli/package.json:15-17 -->

## Learn more

- [Life of an action call](docs/concepts/life-of-an-action-call.md): every step and every ending of a call.
- [Flows](docs/flows/README.md): every flow of every package, as diagrams.

## Licence

keelwerk is available under `FSL-1.1-ALv2`; the terms are in [LICENSE.md](LICENSE.md).
