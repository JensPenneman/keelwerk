# @keelwerk/adapter-postgres

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=adapter-postgres (written by pnpm docs:tables) -->

| Category  | On npm | Needs                                                | Works with |
| --------- | ------ | ---------------------------------------------------- | ---------- |
| ■ Storage | yes    | [Core](../core/README.md), [Data](../data/README.md) | none       |

<!-- src: packages/adapter-postgres/package.json:24-27 -->

<!-- table:end -->

The PostgreSQL adapter: it connects a placement to a database of a supported PostgreSQL major, runs each unit of work as one transaction, and carries wake-ups and broadcasts over `LISTEN` and `NOTIFY`.

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:39-59, packages/adapter-postgres/src/postgres-capabilities.ts:12-36 -->

## Why use it

- A unit of work commits or rolls back as a whole, and its `afterCommit` callbacks never run after a rollback.
- A connection the server ends before a unit's work begins does not fail the unit; the unit begins again on another connection. A connection ended while the work runs fails the unit with `core.unavailable`.
- A role that is a superuser or has `BYPASSRLS` is refused at connect, so row-level security stays on.
- Unique violations, deadlocks, serialisation failures and statement timeouts reach your code as keelwerk's own errors.
- With the accelerations off, units still run and commit, and the change feed sends no `NOTIFY` and opens no `LISTEN` session; broadcast keeps its own `NOTIFY kw_broadcast` and `LISTEN` sessions.

<!-- src: packages/adapter-postgres/test/savepoints.postgres.test.ts:54, packages/adapter-postgres/test/run-postgres-session.test.ts:53, packages/adapter-postgres/test/units.postgres.test.ts:68, packages/adapter-postgres/test/units.postgres.test.ts:75, packages/adapter-postgres/test/errors.postgres.test.ts:49, packages/adapter-postgres/test/errors.postgres.test.ts:83, packages/adapter-postgres/test/errors.postgres.test.ts:100, packages/adapter-postgres/test/errors.postgres.test.ts:131, packages/adapter-postgres/test/accelerations-off.postgres.test.ts:68 -->

## What it adds

### Entry points

<!-- table:entry-points package=adapter-postgres (written by pnpm docs:tables) -->

| Import                       | Main exports                                    | What they give you                                                                                                          |
| ---------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `@keelwerk/adapter-postgres` | `postgresAdapter`                               | The factory of the adapter with the id `postgres` and the dialect `postgres`; you list it in a deployment's infrastructure. |
| `@keelwerk/adapter-postgres` | `PostgresAdapterOptions`, `AccelerationOptions` | The types of the options `postgresAdapter` takes.                                                                           |
| `@keelwerk/adapter-postgres` | `version`                                       | The version of the package as a string.                                                                                     |

<!-- src: packages/adapter-postgres/package.json:8-22, packages/adapter-postgres/src/index.ts:1-4, packages/adapter-postgres/src/postgres-adapter.ts:60-65, packages/adapter-postgres/src/version.ts:1 -->

<!-- table:end -->

### Commands

<!-- table:commands package=adapter-postgres (written by pnpm docs:tables) -->

This package has no commands.

<!-- src: packages/adapter-postgres/src/index.ts:1-4 -->

<!-- table:end -->

### Other parts

<!-- table:parts package=adapter-postgres (written by pnpm docs:tables) -->

This package ships no module.

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:60-65 -->

<!-- table:end -->

## Use it

Install it with `pnpm add @keelwerk/adapter-postgres`.

```ts
import { postgresAdapter } from '@keelwerk/adapter-postgres';
import { defineDeployment, env } from '@keelwerk/core';

const deployment = defineDeployment({
  apps: [portal],
  infrastructure: [postgresAdapter()],
  placements: {
    default: { adapter: 'postgres', url: env('KEELWERK_DATA_URL'), strategy: 'shared-tables' },
  },
});
```

- The placement names the adapter `postgres`, a `url` and the strategy `shared-tables`; no other strategy runs.
- The role in the `url` must be neither a superuser nor `BYPASSRLS`, and the `url` must reach a session: a direct connection or a session-mode pooler.
- Set `ownerUrl` to the role that owns the tables; without it, schema changes that create tables are refused.

<!-- src: examples/portal/.launchway/deployment.ts:1-2, examples/portal/.launchway/deployment.ts:16-19, examples/portal/.launchway/deployment.ts:33-35, packages/adapter-postgres/src/create-postgres-instance.ts:112-116, packages/adapter-postgres/src/check-role.ts:20-24, packages/adapter-postgres/src/postgres-adapter.ts:22-37, packages/adapter-postgres/src/postgres-adapter.ts:50-53 -->

## Flows

<!-- table:flows package=adapter-postgres (written by pnpm docs:tables) -->

| Flow                                                                             | Starts when                            | Endings                     |
| -------------------------------------------------------------------------------- | -------------------------------------- | --------------------------- |
| [Create the adapter](docs/flows/create-the-adapter.md)                           | A deployment creates the adapter       | 3: 1 ok, 2 refused          |
| [Connect the adapter](docs/flows/connect-the-adapter.md)                         | A deployment connects the adapter      | 5: 1 ok, 3 refused, 1 other |
| [Check the server and the role](docs/flows/check-the-server-and-the-role.md)     | The adapter opens its first connection | 5: 1 ok, 3 refused, 1 other |
| [Run a unit of work](docs/flows/run-a-unit-of-work.md)                           | A caller runs a unit of work           | 5: 1 ok, 2 refused, 2 other |
| [Map a driver error of a unit](docs/flows/map-a-driver-error-of-a-unit.md)       | A driver error reaches the adapter     | 7: 4 refused, 3 other       |
| [Publish a broadcast](docs/flows/publish-a-broadcast.md)                         | A caller publishes on a channel        | 5: 1 ok, 4 refused          |
| [Subscribe to a broadcast](docs/flows/subscribe-to-a-broadcast.md)               | A caller subscribes to a channel       | 6: 2 ok, 4 refused          |
| [Send a wake-up after commit](docs/flows/send-a-wake-up-after-commit.md)         | A unit of work commits                 | 3: 3 other                  |
| [Read event wake-ups](docs/flows/read-event-wake-ups.md)                         | A reader asks for event wake-ups       | 3: 3 other                  |
| [Poll the heads](docs/flows/poll-the-heads.md)                                   | A reader needs the heads polled        | 4: 4 other                  |
| [Read job wake-ups](docs/flows/read-job-wake-ups.md)                             | A worker asks for job wake-ups         | 2: 2 other                  |
| [Keep a listen connection](docs/flows/keep-a-listen-connection.md)               | A feed or broadcast opens a session    | 4: 4 other                  |
| [Check the health of the adapter](docs/flows/check-the-health-of-the-adapter.md) | A caller asks for the health           | 3: 3 ok                     |
| [Read the cluster identity](docs/flows/read-the-cluster-identity.md)             | A caller reads the cluster identity    | 3: 1 ok, 1 refused, 1 other |
| [Close the adapter](docs/flows/close-the-adapter.md)                             | A deployment closes the adapter        | 4: 4 other                  |
| [Close the change feed](docs/flows/close-the-change-feed.md)                     | The adapter closes the change feed     | 2: 2 other                  |
| [Close the broadcast](docs/flows/close-the-broadcast.md)                         | The adapter closes the broadcast       | 2: 2 other                  |

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:66-90, packages/adapter-postgres/src/create-postgres-instance.ts:110-151, packages/adapter-postgres/src/check-server-version.ts:8-19, packages/adapter-postgres/src/check-role.ts:8-25, packages/adapter-postgres/src/run-postgres-session.ts:28-147, packages/adapter-postgres/src/map-postgres-error.ts:23-55, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:189-222, packages/adapter-postgres/src/postgres-change-feed.ts:153-300, packages/adapter-postgres/src/listen-connection.ts:44-151, packages/adapter-postgres/src/create-postgres-instance.ts:152-196 -->

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors package=adapter-postgres (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- src: packages/adapter-postgres/src/map-postgres-error.ts:1-55 -->

<!-- table:end -->

<!-- table:error-codes package=adapter-postgres (written by pnpm docs:tables) -->

| Code                     | HTTP | When                                                                                                           | Flows                                                                                                                                                                                                                                                                                                                                          |
| ------------------------ | ---- | -------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.conflict`          | 409  | A statement breaks a unique constraint.                                                                        | [Map a driver error of a unit](docs/flows/map-a-driver-error-of-a-unit.md)                                                                                                                                                                                                                                                                     |
| `core.internal`          | 500  | The connection role is a superuser or has `BYPASSRLS`, or is not listed in `pg_roles`.                         | [Check the server and the role](docs/flows/check-the-server-and-the-role.md)                                                                                                                                                                                                                                                                   |
| `core.payload_too_large` | 413  | A broadcast text is 8000 bytes or more.                                                                        | [Publish a broadcast](docs/flows/publish-a-broadcast.md)                                                                                                                                                                                                                                                                                       |
| `core.reference_missing` | 409  | A statement names a row that does not exist.                                                                   | [Map a driver error of a unit](docs/flows/map-a-driver-error-of-a-unit.md)                                                                                                                                                                                                                                                                     |
| `core.timeout`           | 503  | A statement runs over the unit's timeout.                                                                      | [Map a driver error of a unit](docs/flows/map-a-driver-error-of-a-unit.md)                                                                                                                                                                                                                                                                     |
| `core.unavailable`       | 503  | The adapter is not connected, the database is unreachable or full, or a broadcast is closed, lost or too slow. | [Check the server and the role](docs/flows/check-the-server-and-the-role.md), [Run a unit of work](docs/flows/run-a-unit-of-work.md), [Map a driver error of a unit](docs/flows/map-a-driver-error-of-a-unit.md), [Publish a broadcast](docs/flows/publish-a-broadcast.md), [Subscribe to a broadcast](docs/flows/subscribe-to-a-broadcast.md) |
| `core.unsupported`       | 422  | The strategy is not `shared-tables`, or the server is older than the supported PostgreSQL major.               | [Connect the adapter](docs/flows/connect-the-adapter.md), [Check the server and the role](docs/flows/check-the-server-and-the-role.md)                                                                                                                                                                                                         |
| `core.validation`        | 422  | The placement has no `url` or invalid options, a role name is unusable, or a channel is invalid.               | [Create the adapter](docs/flows/create-the-adapter.md), [Connect the adapter](docs/flows/connect-the-adapter.md), [Publish a broadcast](docs/flows/publish-a-broadcast.md), [Subscribe to a broadcast](docs/flows/subscribe-to-a-broadcast.md)                                                                                                 |

<!-- src: packages/adapter-postgres/src/map-postgres-error.ts:25-53, packages/adapter-postgres/src/check-role.ts:17-24, packages/adapter-postgres/src/check-server-version.ts:13-16, packages/adapter-postgres/src/create-postgres-instance.ts:80, packages/adapter-postgres/src/create-postgres-instance.ts:112-123, packages/adapter-postgres/src/placement-role.ts:17-23, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:92-94, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:151, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:190-203, packages/core/src/storage/broadcast-notification.ts:4-26, packages/core/src/errors/core-error-codes.ts:45, packages/core/src/errors/core-error-codes.ts:156 -->

<!-- table:end -->

## Settings and limits

### Settings

The options of `postgresAdapter`; every one is optional.

<!-- table:settings package=adapter-postgres (written by pnpm docs:tables) -->

| Setting                  | Type        | Range             | Default                                    | What it sets                                                                         |
| ------------------------ | ----------- | ----------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| `applicationName`        | string      | any               | `keelwerk`                                 | The tag of the sessions in `pg_stat_activity`; helper sessions add a suffix.         |
| `clock`                  | clock       | any               | the runtime's clock, else the system clock | The time source of bucket refills and key timestamps.                                |
| `entities`               | function    | any               | none                                       | Finds the descriptor of a relation's target by entity reference.                     |
| `ownerUrl`               | string      | a connection url  | none                                       | The role that owns the tables and runs schema changes.                               |
| `keyWrapper`             | key wrapper | any               | the runtime's key wrapper                  | Wraps the key material of the key stores; without one they refuse.                   |
| `accelerations.rowLocks` | boolean     | `true` or `false` | `true`                                     | `false` reports no row locks, so units use expected versions and counter rows.       |
| `accelerations.notify`   | boolean     | `true` or `false` | `true`                                     | `false` reports a poll change feed, sends no `NOTIFY` and opens no `LISTEN` session. |

<!-- src: packages/adapter-postgres/src/postgres-adapter-options.ts:6-23, packages/adapter-postgres/src/acceleration-options.ts:5-11, packages/adapter-postgres/src/resolve-postgres-clock.ts:9, packages/adapter-postgres/src/create-postgres-instance.ts:84, packages/adapter-postgres/src/postgres-adapter.ts:99 -->

<!-- table:end -->

The placement holds two more options under `options`, both positive integers in milliseconds, and an unknown key is refused.

<!-- table:settings placement=options (written by pnpm docs:tables) -->

| Setting                      | Type    | Range       | Default | What it sets                                                  |
| ---------------------------- | ------- | ----------- | ------- | ------------------------------------------------------------- |
| `idleInTransactionTimeoutMs` | integer | `1` or more | `30000` | The time after which the server ends a transaction left idle. |
| `connectionTimeoutMs`        | integer | `1` or more | `10000` | How long the adapter waits for a new connection.              |

<!-- src: packages/adapter-postgres/src/postgres-options-schema.ts:4-52, packages/adapter-postgres/src/postgres-placement-options.ts:3-6, packages/adapter-postgres/src/connections/create-postgres-pool.ts:30-31 -->

<!-- table:end -->

You pass the adapter options to `postgresAdapter` and the placement options in the placement's `options`; the pool size and its idle timeout come from the placement's `pool`.

<!-- src: packages/adapter-postgres/src/postgres-adapter.ts:60, packages/adapter-postgres/src/create-postgres-instance.ts:120-133 -->

### Fixed limits

| Limit                          | Value                                | Applies to              |
| ------------------------------ | ------------------------------------ | ----------------------- |
| Server version                 | PostgreSQL `18` or newer             | connect                 |
| Placement strategy             | `shared-tables` only                 | connect                 |
| Wake-up polling interval       | `1000` ms                            | the change feed         |
| Wake-up coalescing window      | `50` ms                              | the change feed         |
| Wake-up payload                | `7500` bytes                         | the change feed         |
| Notification send timeout      | `5000` ms                            | wake-ups and broadcasts |
| Broadcast text                 | fewer than `8000` bytes              | publish                 |
| Broadcast queue per subscriber | `1024` payloads                      | subscribe               |
| Broadcast heartbeat            | every `5000` ms, `3000` ms to answer | the broadcast session   |

<!-- src: packages/adapter-postgres/src/check-server-version.ts:5, packages/adapter-postgres/src/create-postgres-instance.ts:112, packages/adapter-postgres/src/postgres-change-feed.ts:25, packages/adapter-postgres/src/postgres-change-feed.ts:74, packages/adapter-postgres/src/notifier.ts:31-32, packages/adapter-postgres/src/notify-sender.ts:47, packages/core/src/storage/broadcast-notification.ts:4, packages/adapter-postgres/src/broadcast/create-postgres-broadcast.ts:16-17 -->

## Related packages

<!-- table:related package=adapter-postgres (written by pnpm docs:tables) -->

| Package                   | Relation | What it adds here                                                                                      |
| ------------------------- | -------- | ------------------------------------------------------------------------------------------------------ |
| [Core](../core/README.md) | needs    | The adapter contract, errors, clock and broadcast text the adapter implements and uses.                |
| [Data](../data/README.md) | needs    | The SQL stores, unit, change feed polling and schema operations the adapter runs over its connections. |

<!-- src: packages/adapter-postgres/package.json:24-27, packages/adapter-postgres/src/postgres-adapter.ts:1-8 -->

<!-- table:end -->
