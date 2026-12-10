# @keelwerk/data

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=data (written by pnpm docs:tables) -->

| Category  | On npm | Needs                     | Works with |
| --------- | ------ | ------------------------- | ---------- |
| ■ Storage | yes    | [Core](../core/README.md) | none       |

<!-- table:end -->

Where keelwerk keeps its rows: a data adapter stores them and runs units of work on them, with an in-memory adapter, a PGlite adapter, SQL helpers and a test kit.

<!-- src: packages/data/package.json:9-24, packages/data/src/memory/memory-adapter.ts:15-22, packages/data/src/pglite/pglite-adapter.ts:84-93 -->

## Why use it

- A unit of work (one transaction) commits all its writes together; when it throws, none of them is kept.
- A read-only unit refuses writes.
- A unit started inside another unit of the same PGlite adapter is refused, not left waiting.
- A cursor issued for another sort or filter is refused with `core.cursor_mismatch`.

<!-- src: packages/data/test/pglite-units.test.ts:35, packages/data/test/pglite-units.test.ts:49, packages/data/test/pglite-units.test.ts:185, packages/data/src/sql/decode-cursor.test.ts:31-36 -->

## What it adds

### Entry points

| Import                       | Main exports                                                               | What they give you                                                                                           |
| ---------------------------- | -------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| `@keelwerk/data`             | `memoryAdapter`                                                            | A data adapter that keeps rows in memory, with the reference behaviour the other adapters are compared with. |
| `@keelwerk/data`             | `pollChangeFeed`                                                           | A change feed that asks every interval which scopes gained events and wakes its readers.                     |
| `@keelwerk/data`             | `jobWakeStream`                                                            | The reader side of the job wake-ups: which queues have new jobs.                                             |
| `@keelwerk/data`             | `compileRowQuery`                                                          | Turns a row query (filter, sort, paging) into one SQL statement.                                             |
| `@keelwerk/data`             | `encodeCursor`, `decodeCursor`, `cursorSignature`                          | Builds a page cursor, checks one against its sort and filter, and signs the sort and filter.                 |
| `@keelwerk/data`             | `frameworkTablesDdl`                                                       | The statements that create keelwerk's own tables in a namespace.                                             |
| `@keelwerk/data/pglite`      | `pgliteAdapter`                                                            | A PGlite database (PostgreSQL in the process) as a data adapter; its `unit` runs one unit of work.           |
| `@keelwerk/data/pglite`      | `pgliteAdapterFactory`                                                     | The same adapter as the deployment adapter `pglite`, for deployment files.                                   |
| `@keelwerk/data/pglite`      | `provisionApplicationRole`                                                 | Creates the database role the units run as and grants it what a namespace needs.                             |
| `@keelwerk/data/conformance` | `conformanceEntities`, `randomConditions`, `oracleSelect`, `aesKeyWrapper` | Fixtures, random generators and reference answers for tests of data adapters.                                |

<!-- src: packages/data/package.json:9-24, packages/data/src/index.ts:1-95, packages/data/src/pglite/index.ts:1-16, packages/data/src/conformance/index.ts:1-20, packages/data/src/pglite/pglite-adapter-factory.ts:36-45 -->

### Commands

This package has no commands; it is a library, not a command line tool.

<!-- src: packages/data/package.json:1-30 -->

### Other parts

This package ships no module and declares no parts of its own; its functions are listed above.

<!-- src: packages/data/package.json:1-30 -->

## Use it

Install it with `pnpm add @keelwerk/data`.

```ts
import { pgliteAdapter } from '@keelwerk/data/pglite';

const adapter = pgliteAdapter({ deploymentId: 'my-deployment' }, { dataDir: './data' });
await adapter.connect();
// ... run units with adapter.unit(namespace, scope, async (u) => { ... })
await adapter.close(1000);
```

- Without `dataDir`, the database lives in memory.
- The adapter runs its units as the role `kw_app` by default; a role that is a superuser or bypasses row-level security is refused at `connect`.
- It depends on `@keelwerk/core`, PGlite and Kysely; `fast-check` is an optional peer, used by `@keelwerk/data/conformance`.

<!-- src: packages/data/src/pglite/pglite-adapter.ts:97, packages/data/src/pglite/pglite-adapter.ts:158-174, packages/data/test/pglite-units.test.ts:215-219, packages/data/package.json:46-67, packages/data/src/conformance/random-rows.ts:1-3 -->

## Flows

<!-- table:flows package=data (written by pnpm docs:tables) -->

| Flow                                                   | Starts when                              | Endings                     |
| ------------------------------------------------------ | ---------------------------------------- | --------------------------- |
| [Run a unit of work](docs/flows/run-a-unit-of-work.md) | A caller runs `unit` on a PGlite adapter | 6: 1 ok, 1 refused, 4 other |
| [Decode a cursor](docs/flows/decode-a-cursor.md)       | A caller decodes a page cursor           | 7: 1 ok, 6 refused          |
| [Take jobs](docs/flows/take-jobs.md)                   | A worker takes jobs from a queue         | 5: 3 ok, 2 refused          |

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- src: packages/data/src/sql/decode-cursor.ts:4-6, packages/data/src/pglite/pglite-adapter.ts:128-135 -->

<!-- table:error-codes package=data (written by pnpm docs:tables) -->

| Code                   | HTTP | When                                                                                  | Flows                                                  |
| ---------------------- | ---- | ------------------------------------------------------------------------------------- | ------------------------------------------------------ |
| `core.cursor_mismatch` | 422  | A page cursor is not valid, or it was issued for another sort, filter or field types. | [Decode a cursor](docs/flows/decode-a-cursor.md)       |
| `core.internal`        | 500  | A job names a group whose row is gone, so the counts of its jobs would drift.         | [Take jobs](docs/flows/take-jobs.md)                   |
| `core.timeout`         | 503  | A unit waited longer than its `timeoutMs` for the adapter's turn.                     | [Run a unit of work](docs/flows/run-a-unit-of-work.md) |

<!-- table:end -->

## Settings and limits

### Settings

<!-- table:settings module=data (written by pnpm docs:tables) -->

| Setting              | Type     | Range                                                                                             | Default                   | What it sets                                               |
| -------------------- | -------- | ------------------------------------------------------------------------------------------------- | ------------------------- | ---------------------------------------------------------- |
| `role`               | string   | a plain role name; one that is a superuser or bypasses row-level security is refused at `connect` | `kw_app`                  | The database role the units run as.                        |
| `dataDir`            | string   | a directory path                                                                                  | in memory                 | Where the database files are kept.                         |
| `clock`              | clock    | any clock                                                                                         | the system clock          | The time source of bucket refills and key timestamps.      |
| `onAfterCommitError` | function | any function                                                                                      | rethrown from a microtask | Receives the error of an after-commit callback that threw. |

<!-- src: packages/data/src/pglite/pglite-adapter.ts:46-56, packages/data/src/pglite/pglite-adapter.ts:97, packages/data/src/pglite/pglite-adapter.ts:165-172 -->

<!-- table:end -->

You pass these values in the options object of `pgliteAdapter`, its second argument. `pgliteAdapterFactory` takes the directory from the `url` of a placement and creates it with mode `0o700`; `memory://` or no `url` keeps the database in memory.

<!-- src: packages/data/src/pglite/pglite-adapter.ts:93-96, packages/data/src/pglite/pglite-adapter-factory.ts:10-19, packages/data/src/pglite/pglite-adapter-factory.ts:51-52 -->

### Fixed limits

| Limit              | Value                                                     | Applies to                                                      |
| ------------------ | --------------------------------------------------------- | --------------------------------------------------------------- |
| Row query offset   | `10000` by default; the request's `maxOffset` replaces it | `compileRowQuery`                                               |
| Cursor signature   | `8` bytes                                                 | `cursorSignature`                                               |
| Receipt claim wait | `1000` ms                                                 | a concurrent duplicate waiting for the first unit's receipt row |

<!-- src: packages/data/src/sql/compile-row-query.ts:81, packages/data/src/sql/compile-row-query.ts:100, packages/data/src/sql/cursor-signature.ts:44, packages/data/src/sql/sql-receipt-store.ts:49-51, packages/data/src/sql/sql-receipt-store.ts:146-154 -->

## Related packages

<!-- table:related package=data (written by pnpm docs:tables) -->

| Package                                             | Relation | What it adds here                                    |
| --------------------------------------------------- | -------- | ---------------------------------------------------- |
| [Core](../core/README.md)                           | needs    | The types, values and errors this package builds on. |
| [PostgreSQL adapter](../adapter-postgres/README.md) | used by  | Depends on this package at run time.                 |
| [CLI](../cli/README.md)                             | used by  | Depends on this package at run time.                 |
| [Testing](../testing/README.md)                     | used by  | Depends on this package at run time.                 |

<!-- table:end -->
