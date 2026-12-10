# @keelwerk/testing

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=testing (written by pnpm docs:tables) -->

| Category              | On npm | Needs                                                                               | Works with |
| --------------------- | ------ | ----------------------------------------------------------------------------------- | ---------- |
| ✚ Clients and tooling | yes    | [Client](../client/README.md), [Core](../core/README.md), [Data](../data/README.md) | none       |

<!-- src: packages/testing/package.json:1-3, packages/testing/package.json:13-19, packages/testing/package.json:20-25 -->

<!-- table:end -->

Test helpers for keelwerk apps: start an app in one process, call its actions, check policy decisions and replays, and run the shared conformance suites that adapters and transports pass.

<!-- src: packages/testing/src/index.ts:1-99, packages/testing/src/harness/start-test-runtime.ts:50, packages/testing/src/harness/create-local-client.ts:152, packages/testing/src/policy/expect-allowed.ts:10, packages/testing/src/replay/expect-reproduces.ts:25 -->

## Why use it

- An action call in a test runs through the same invoker as a deployment, in one process, with no server.
- `expectAllowed` fails when the call ends in any `core.` error, so a call the pipeline refused cannot pass as allowed.
- `expectDenied` fails unless the call ends in a `forbidden` or `unauthenticated` error, so a call that got through cannot pass as refused.
- `runInMemory` returns the pipeline's errors as data, so a test reads them without a throw.
- A recorded command re-decides to its stored result, or the check lists each difference.

<!-- src: packages/testing/test/slice-1.test.ts:53, packages/testing/src/policy/expect-allowed.test.ts:10, packages/testing/src/policy/expect-denied.test.ts:22, packages/testing/test/drive.test.ts:276, packages/testing/test/kernel/flags.test.ts:165 -->

## What it adds

### Entry points

| Import                       | Main exports                                                                                | What they give you                                                                                                  |
| ---------------------------- | ------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `@keelwerk/testing`          | `startTestRuntime`, `createLocalClient`, `testPrincipal`, `testOperator`, `testCarrier`     | An app running in one process, with a client and test principals.                                                   |
| `@keelwerk/testing`          | `runInMemory`, `drive`, `dumpDatabase`, `findPlaintext`                                     | One command on the in-memory adapter, a handler driven step by step, and a database dump searched for plain values. |
| `@keelwerk/testing`          | `expectAllowed`, `expectDenied`, `expectReproduces`                                         | Assertions on policy decisions and recorded commands.                                                               |
| `@keelwerk/testing`          | `describeAdapterConformance`, `describeTransportConformance`, `describeOperatorConformance` | Shared suites that an adapter or a transport runs against itself.                                                   |
| `@keelwerk/testing/postgres` | `startPostgres`, `guardClientConnections`, `declareDeadlocks`                               | A PostgreSQL container for tests, with checks for open connections and deadlocks.                                   |
| `@keelwerk/testing/fixtures` | `libraryApp`                                                                                | Fixture apps that the package's own tests use.                                                                      |
| `@keelwerk/testing/types`    | `ExpectValidApp`, `HasAction`, `HasEntity`, `EventOf`, `InputOf`, `ResultOf`                | Compile-time checks on the shape of an app, and the types of an action's input and result.                          |

<!-- src: packages/testing/src/index.ts:1-99, packages/testing/package.json:13-25, packages/testing/src/postgres/index.ts:1-10, packages/testing/src/types/index.ts:1-4, packages/testing/test/slice-1.test.ts:17 -->

### Commands

This package declares no commands.

### Other parts

This package ships no module.

## Use it

Install it with `pnpm add @keelwerk/testing`.

```ts
const runtime = await startTestRuntime(libraryApp);
afterAll(() => runtime.stop());

const ada = createLocalClient(runtime, { principal: testPrincipal('ada') });
```

- It needs `vitest`, a peer dependency; the checks use its `expect`.
- `libraryApp` is a fixture app from the `./fixtures` export; the example passes it as the app.
- `testPrincipal(null)` makes an anonymous caller for the same runtime.

<!-- src: packages/testing/test/slice-1.test.ts:21-25, packages/testing/package.json:45-47 -->

## Flows

<!-- table:flows package=testing (written by pnpm docs:tables) -->

| Flow                                                                                       | Starts when                                    | Endings                     |
| ------------------------------------------------------------------------------------------ | ---------------------------------------------- | --------------------------- |
| [Start a test runtime](docs/flows/start-a-test-runtime.md)                                 | A test calls startTestRuntime                  | 8: 1 ok, 1 refused, 6 other |
| [Create a local client](docs/flows/create-a-local-client.md)                               | A test calls createLocalClient                 | 2: 1 ok, 1 refused          |
| [Call an action in a test](docs/flows/call-an-action-in-a-test.md)                         | A test calls client.invoke or client.attempt   | 3: 1 ok, 1 refused, 1 other |
| [Run an action in memory](docs/flows/run-an-action-in-memory.md)                           | A test calls runInMemory                       | 3: 1 ok, 2 other            |
| [Dump a database](docs/flows/dump-a-database.md)                                           | A test calls dumpDatabase                      | 2: 1 ok, 1 other            |
| [Check a recorded command](docs/flows/check-a-recorded-command.md)                         | A test calls expectReproduces                  | 2: 1 ok, 1 other            |
| [Find a tenant address](docs/flows/find-a-tenant-address.md)                               | A check calls tenantAddress                    | 2: 1 ok, 1 other            |
| [Find plaintext in a dump](docs/flows/find-plaintext-in-a-dump.md)                         | A test calls findPlaintext                     | 2: 2 ok                     |
| [Resolve a test secret](docs/flows/resolve-a-test-secret.md)                               | The runtime resolves a secret                  | 2: 2 ok                     |
| [Create a durable PGlite adapter](docs/flows/create-a-durable-pglite-adapter.md)           | A test calls durablePgliteFactory create       | 2: 1 ok, 1 refused          |
| [Drive a command with answers](docs/flows/drive-a-command-with-answers.md)                 | A test calls drive and then returns            | 8: 1 ok, 7 other            |
| [Drive a command to a failure](docs/flows/drive-a-command-to-a-failure.md)                 | A test calls drive and then throws             | 4: 1 ok, 3 other            |
| [Expect a call to be allowed](docs/flows/expect-a-call-allowed.md)                         | A test calls expectAllowed with a call         | 4: 2 ok, 2 other            |
| [Expect a call to be denied](docs/flows/expect-a-call-denied.md)                           | A test calls expectDenied with a call          | 5: 1 ok, 4 other            |
| [Settle reactions](docs/flows/settle-reactions.md)                                         | A test calls settleReactions                   | 3: 1 ok, 2 other            |
| [Start a PostgreSQL container](docs/flows/start-a-postgresql-container.md)                 | A test calls startPostgres                     | 4: 1 ok, 3 other            |
| [Stop a PostgreSQL container](docs/flows/stop-a-postgresql-container.md)                   | A test calls stop on the container             | 5: 1 ok, 4 other            |
| [Restart a PostgreSQL server](docs/flows/restart-a-postgresql-server.md)                   | A test calls stopServer and startServer        | 4: 1 ok, 3 other            |
| [Guard client connections](docs/flows/guard-client-connections.md)                         | A setup file calls guardClientConnections      | 4: 1 ok, 3 other            |
| [Declare deadlocks](docs/flows/declare-deadlocks.md)                                       | A test case calls declareDeadlocks             | 2: 1 ok, 1 other            |
| [Run the adapter conformance suites](docs/flows/run-the-adapter-conformance-suites.md)     | A test file calls describeAdapterConformance   | 8: 1 ok, 7 other            |
| [Run the transport conformance suites](docs/flows/run-the-transport-conformance-suites.md) | A test file calls describeTransportConformance | 2: 1 ok, 1 other            |
| [Decode an answer](docs/flows/decode-an-answer.md)                                         | A codec calls decodeAnswer                     | 5: 2 ok, 3 other            |
| [Send a call to a transport](docs/flows/send-a-call-to-a-transport.md)                     | A case calls sendCall                          | 2: 1 ok, 1 other            |

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=testing (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- table:end -->

<!-- table:error-codes package=testing (written by pnpm docs:tables) -->

| Code                    | HTTP | When                                                                       | Flows                                                                            |
| ----------------------- | ---- | -------------------------------------------------------------------------- | -------------------------------------------------------------------------------- |
| `core.internal`         | 500  | The app's registry has a problem of severity `error`.                      | [Start a test runtime](docs/flows/start-a-test-runtime.md)                       |
| `core.live_unavailable` | 503  | The call asks to wait for effects.                                         | [Call an action in a test](docs/flows/call-an-action-in-a-test.md)               |
| `core.not_found`        | 404  | The runtime has no tenant with the name given.                             | [Create a local client](docs/flows/create-a-local-client.md)                     |
| `core.unsupported`      | 422  | The placement strategy of a durable PGlite adapter is not `shared-tables`. | [Create a durable PGlite adapter](docs/flows/create-a-durable-pglite-adapter.md) |

<!-- src: packages/testing/src/harness/start-test-runtime.ts:54-61, packages/testing/src/harness/live-unavailable.ts:4-10, packages/testing/src/harness/create-local-client.ts:161-163 -->

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

The options of `startTestRuntime`; every option is optional.

<!-- table:settings module=testing (written by pnpm docs:tables) -->

| Setting             | Type                             | Range                                                 | Default                       | What it sets                                                              |
| ------------------- | -------------------------------- | ----------------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------- |
| `tenants`           | list of names                    | any names                                             | `['acme', 'globex']`          | The tenants to create, by name.                                           |
| `tenantApiVersions` | map from tenant name to text     | any text                                              | none                          | The API version a tenant is pinned to; the head answers when none is set. |
| `clock`             | `Clock`                          | any clock                                             | the system clock              | The time source of the runtime.                                           |
| `adapter`           | `memory`, `pglite` or an adapter | `memory`, `pglite` or an adapter object               | `memory`                      | Where the app's rows are kept.                                            |
| `external`          | factory and URL                  | a factory with its database URL                       | none                          | Runs the app on an adapter factory and the database it names.             |
| `logger`            | `Logger`                         | any logger                                            | the core's no-op logger       | Where the runtime logs.                                                   |
| `config`            | record by module id              | any values                                            | none                          | The backend's configuration by module id.                                 |
| `operators`         | boolean                          | `true` or `false`                                     | `false`                       | Whether a claim `operator: true` makes a caller an operator.              |
| `workers`           | `true` or an object              | `true`, or queues with slots, capabilities and egress | absent                        | Starts the kernel workers; `true` gives every action queue four slots.    |
| `signal`            | `AbortSignal`                    | any signal                                            | none                          | Ends a start that waits for a database, with `core.unavailable`.          |
| `drainSeconds`      | integer                          | any integer                                           | `60`                          | Seconds that `stop` gives running services; only with workers.            |
| `join`              | backend id and tenant ids        | needs `external`                                      | none                          | Attaches to a deployment that another runtime created.                    |
| `eventWorkers`      | list of event workers            | any workers                                           | none                          | Event workers added to the deployment's infrastructure.                   |
| `ledgers`           | list of ledger sinks             | any sinks                                             | none                          | Append-only logs outside the placement that receive erasure records.      |
| `env`               | record of text                   | any text                                              | none                          | The environment the runtime reads flags from.                             |
| `keyCache`          | `ttlMs`                          | any milliseconds; `0` keeps no key                    | 60 seconds                    | How long an unwrapped scope key lives.                                    |
| `flagProviders`     | list of flag providers           | any providers                                         | none                          | Flag providers added after the targeting provider.                        |
| `host`              | infrastructure entry             | the HTTP host entry                                   | none                          | The deployment's HTTP host; with it the runtime listens.                  |
| `timers`            | `LiveTimers`                     | any timers                                            | timers on the runtime's clock | The waits of a live carrier.                                              |

<!-- src: packages/testing/src/harness/test-runtime-options.ts:15-93, packages/testing/src/harness/start-test-runtime.ts:65-66, packages/testing/src/harness/start-test-runtime.ts:99 -->

<!-- table:end -->

The options are passed to `startTestRuntime` in the test; the package reads no environment variable and no configuration file.

<!-- src: packages/testing/src/harness/start-test-runtime.ts:50-66, packages/testing/src/harness/test-runtime-options.ts:15 -->

### Fixed limits

| Limit                                      | Value                            | Applies to                                                                                         |
| ------------------------------------------ | -------------------------------- | -------------------------------------------------------------------------------------------------- |
| Rounds that `settleReactions` runs         | `40`                             | `settleReactions`; a round that does nothing ends it, and 40 rounds without rest throw an `Error`. |
| Test client addresses                      | `198.18.0.1` to `198.19.255.254` | `clientAddresses()`, one address a call of a local client; a `RangeError` when they run out.       |
| Host ports that `startPostgres` picks      | `20000` to `29999`               | `startPostgres`                                                                                    |
| Server options of the PostgreSQL container | `max_connections=200`            | `startPostgres`                                                                                    |
| Master key of the test runtime             | 32 bytes, each of value `7`      | The keys of a test runtime, under the name `KEELWERK_TEST_MASTER_KEY`.                             |
| Application role of a test database        | `kw_app`                         | The role that tests connect as, without superuser or bypass rights.                                |
| Connection grace after a test file         | `2000` ms                        | `assertConnectionsClosed` and `guardClientConnections`                                             |

<!-- src: packages/testing/src/harness/settle-reactions.ts:1, packages/testing/src/harness/client-addresses.ts:7, packages/testing/src/postgres/free-host-port.ts:9, packages/testing/src/postgres/postgres-image.ts:2, packages/testing/src/postgres/server-options.ts:2, packages/testing/src/harness/test-master-key-bytes.ts:2, packages/testing/src/postgres/create-application-role.ts:18, packages/testing/src/postgres/assert-connections-closed.ts:6 -->

## Related packages

<!-- table:related package=testing (written by pnpm docs:tables) -->

| Package                                       | Relation   | What it adds here                                                  |
| --------------------------------------------- | ---------- | ------------------------------------------------------------------ |
| [Client](../client/README.md)                 | needs      | The client types that `createLocalClient` returns.                 |
| [Core](../core/README.md)                     | needs      | The app runtime, errors and principal types that the helpers call. |
| [Data](../data/README.md)                     | needs      | The in-memory and PGlite adapters that the runtime starts on.      |
| [HTTP transport](../transport-http/README.md) | works with | The host entry that the runtime listens on, given as `host`.       |

<!-- table:end -->

<!-- src: packages/testing/package.json:13-19, packages/testing/package.json:45-50, packages/testing/src/harness/start-test-runtime.ts:1-19 -->
