# @keelwerk/transport-graphql

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=transport-graphql (written by pnpm docs:tables) -->

| Category     | On npm | Needs                     | Works with                                    |
| ------------ | ------ | ------------------------- | --------------------------------------------- |
| ◆ Transports | no     | [Core](../core/README.md) | [HTTP transport](../transport-http/README.md) |

<!-- table:end -->

<!-- src: packages/transport-graphql/package.json:4, packages/transport-graphql/package.json:30-32, packages/transport-graphql/src/graphql-transport.ts:13, packages/transport-http/src/http-host-entry.ts:6 -->

A GraphQL endpoint for an app: the schema comes from each API version's surface, and queries, mutations, batches and subscriptions run behind limits checked before any row is read.

<!-- src: packages/transport-graphql/src/create-graphql-adapter.ts:9-24, packages/transport-graphql/src/mount/create-graphql-handler.ts:79-85 -->

## Why use it

- A request over a limit is refused before any row is read.
- Only `application/json` bodies reach execution, so a form sent from another site never runs.
- A GET never runs an operation, in development too.
- A validation error never suggests a neighbouring field name.
- The credentials of a subscription socket appear in no frame, close reason or log line.

<!-- src: packages/transport-graphql/test/limits-pages.test.ts:31, packages/transport-graphql/test/limits.test.ts:147, packages/transport-graphql/test/limits.test.ts:184, packages/transport-graphql/test/failures.test.ts:103, packages/transport-graphql/test/graphql-ws-protocol.test.ts:65 -->

## What it adds

### Endpoints

<!-- table:endpoints module=graphql (written by pnpm docs:tables) -->

| Method and path                                                         | What it answers                                                                                                                      | Refusals                                                                                                                        |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| `POST` on the mount path, `/graphql` by default                         | Queries, mutations and batches sent as JSON. A subscription runs alone with `Accept: text/event-stream` and answers an event stream. | `core.malformed_request`, `core.payload_too_large`, `core.validation`, `core.unsupported`, `core.not_found`, `core.unavailable` |
| `GET` on the mount path                                                 | In development with `Accept: text/html`, the GraphiQL page. Otherwise nothing runs.                                                  | `core.unsupported`                                                                                                              |
| WebSocket upgrade on the mount path, subprotocol `graphql-transport-ws` | Subscriptions only; queries and mutations go over HTTP.                                                                              | `core.not_found` when the backend's `websocket` is `false`                                                                      |

<!-- src: packages/transport-graphql/src/mount/mount-graphql.ts:61-66, packages/transport-graphql/src/mount/create-graphql-handler.ts:100-121, packages/transport-graphql/src/mount/create-graphql-handler.ts:133-144, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:67-72 -->

<!-- table:end -->

### Other parts

<!-- table:parts module=graphql (written by pnpm docs:tables) -->

| Part                                           | Kind             | Plugs into                   | What it does                                                                 |
| ---------------------------------------------- | ---------------- | ---------------------------- | ---------------------------------------------------------------------------- |
| `graphql`                                      | transport module | the `modules` list of an app | Registers the endpoint; it requires the contract `httpHost`.                 |
| `graphqlTransport`                             | function         | none                         | Makes the module value with its static options.                              |
| `createGraphqlAdapter`                         | function         | none                         | Builds the adapter: name, capabilities, check, artifacts and mount.          |
| `checkGraphqlSurface`                          | function         | none                         | Lists the problems an API surface has for GraphQL; empty when there is none. |
| `buildGraphqlSchema`                           | function         | none                         | Builds the schema of one API surface; throws a `TypeError` on a problem.     |
| `generated/graphql/<app>/<apiVersion>.graphql` | artifact         | the generator of the app     | The printed schema of each API version, sorted, one file per version.        |

<!-- src: packages/transport-graphql/src/module.ts:5, packages/transport-graphql/src/graphql-transport.ts:10-21, packages/transport-graphql/src/create-graphql-adapter.ts:13-24, packages/transport-graphql/src/check/check-graphql-surface.ts:10, packages/transport-graphql/src/index.ts:8, packages/transport-graphql/src/sdl/sdl-artifact.ts:5-12 -->

<!-- table:end -->

## Use it

This package is not published to npm; apps in this repository use it from the workspace.

```ts
import { defineApp } from '@keelwerk/core';
import { live } from '@keelwerk/live';
import { graphql } from '@keelwerk/transport-graphql';

export const shipped = defineApp({
  id: 'shipped',
  modules: [live, graphql],
});
```

- The module requires the contract `httpHost`, which the HTTP transport provides.
- A backend turns on subscriptions over a WebSocket with its `websocket` setting; the socket uses the path of the endpoint.

<!-- src: packages/transport-graphql/test/support/graphql-conformance-app.ts:1-9, packages/transport-graphql/src/graphql-transport.ts:13, packages/transport-http/src/http-host-entry.ts:6, packages/transport-graphql/src/graphql-config.ts:7 -->

## Flows

<!-- table:flows package=transport-graphql (written by pnpm docs:tables) -->

| Flow                                                                                     | Starts when                              | Endings                     |
| ---------------------------------------------------------------------------------------- | ---------------------------------------- | --------------------------- |
| [Answer a GraphQL request](docs/flows/answer-a-graphql-request.md)                       | A client calls the GraphQL path          | 6: 2 ok, 3 refused, 1 other |
| [Read a GraphQL request body](docs/flows/read-a-graphql-request-body.md)                 | A POST reaches the body step             | 6: 5 refused, 1 other       |
| [Read the parameters of a request](docs/flows/read-the-parameters-of-a-request.md)       | A parsed body reaches the check          | 7: 6 refused, 1 other       |
| [Check the documents of a request](docs/flows/check-the-documents-of-a-request.md)       | The parameters of a request pass         | 4: 3 refused, 1 other       |
| [Measure the selection of a request](docs/flows/measure-the-selection-of-a-request.md)   | The query texts of a request parse       | 8: 7 refused, 1 other       |
| [Run a GraphQL operation](docs/flows/run-a-graphql-operation.md)                         | A checked request reaches execution      | 5: 2 ok, 1 refused, 2 other |
| [Run a command field](docs/flows/run-a-command-field.md)                                 | A mutation field runs a command          | 4: 3 ok, 1 other            |
| [Resolve a node by id](docs/flows/resolve-a-node-by-id.md)                               | A query asks for node or nodes           | 7: 5 ok, 1 refused, 1 other |
| [Stream a subscription](docs/flows/stream-a-subscription.md)                             | A subscription field runs                | 4: 2 ok, 2 other            |
| [Open a subscription socket](docs/flows/open-a-subscription-socket.md)                   | A client upgrades to the GraphQL path    | 7: 4 refused, 3 other       |
| [Check a surface for GraphQL](docs/flows/check-a-surface-for-graphql.md)                 | The host checks an API surface           | 5: 1 ok, 4 other            |
| [Mount the GraphQL endpoint](docs/flows/mount-the-graphql-endpoint.md)                   | The host mounts the transport            | 4: 1 ok, 3 other            |
| [Read a referenced row](docs/flows/read-a-referenced-row.md)                             | A reference object is selected           | 5: 3 ok, 1 refused, 1 other |
| [Read a to-many relation](docs/flows/read-a-to-many-relation.md)                         | A relation field is selected             | 3: 1 ok, 1 refused, 1 other |
| [Read one row by id](docs/flows/read-one-row-by-id.md)                                   | A query asks for an entity by id         | 4: 2 ok, 1 refused, 1 other |
| [Map an answer to GraphQL form](docs/flows/map-an-answer-to-graphql-form.md)             | Yoga finishes an execution result        | 2: 2 ok                     |
| [Size a response](docs/flows/size-a-response.md)                                         | Yoga hands over an answer                | 4: 4 ok                     |
| [Choose the Accept for Yoga](docs/flows/choose-the-accept-for-yoga.md)                   | A checked request reaches execution      | 3: 3 ok                     |
| [Write the schema file](docs/flows/write-the-schema-file.md)                             | The generator asks for the artifacts     | 4: 1 ok, 3 other            |
| [Coerce a scalar value](docs/flows/coerce-a-scalar-value.md)                             | A scalar meets a value                   | 3: 2 ok, 1 other            |
| [Build the schema of a surface](docs/flows/build-the-schema-of-a-surface.md)             | The check builds a schema                | 4: 1 ok, 3 other            |
| [Build an entity type](docs/flows/build-an-entity-type.md)                               | The build asks for an entity type        | 5: 2 ok, 3 other            |
| [Build the query fields of an action](docs/flows/build-the-query-fields-of-an-action.md) | The build asks for the fields of a query | 4: 4 ok                     |
| [Build a mutation field](docs/flows/build-a-mutation-field.md)                           | The build asks for a mutation field      | 2: 2 ok                     |
| [Build a subscription field](docs/flows/build-a-subscription-field.md)                   | The build asks for a subscription field  | 3: 1 ok, 2 other            |
| [Close the endpoint](docs/flows/close-the-endpoint.md)                                   | The host closes the endpoint             | 2: 2 other                  |

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=graphql (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- src: packages/transport-graphql/src/graphql-transport.ts:10-21 -->

<!-- table:end -->

<!-- table:error-codes package=transport-graphql (written by pnpm docs:tables) -->

| Code                       | HTTP                                                                                                                               | When                                                                                                          | Flows                                                                                                                                                                                                                                                                                                          |
| -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.command_id_reserved` | 422                                                                                                                                | A command id has the form the kernel keeps for itself.                                                        | [Run a command field](docs/flows/run-a-command-field.md)                                                                                                                                                                                                                                                       |
| `core.malformed_request`   | 400                                                                                                                                | A body, a request or a query text is malformed; a command id is no UUID or ULID.                              | [Read a GraphQL request body](docs/flows/read-a-graphql-request-body.md), [Read the parameters of a request](docs/flows/read-the-parameters-of-a-request.md), [Check the documents of a request](docs/flows/check-the-documents-of-a-request.md), [Run a command field](docs/flows/run-a-command-field.md)     |
| `core.not_found`           | 404                                                                                                                                | The path is not the root; the schema is not served; the backend has no `websocket`.                           | [Answer a GraphQL request](docs/flows/answer-a-graphql-request.md), [Run a GraphQL operation](docs/flows/run-a-graphql-operation.md), [Open a subscription socket](docs/flows/open-a-subscription-socket.md)                                                                                                   |
| `core.payload_too_large`   | 413                                                                                                                                | The body is larger than `maxBodyBytes`.                                                                       | [Read a GraphQL request body](docs/flows/read-a-graphql-request-body.md)                                                                                                                                                                                                                                       |
| `core.unavailable`         | 503                                                                                                                                | The endpoint is closing; a socket's session is not valid.                                                     | [Answer a GraphQL request](docs/flows/answer-a-graphql-request.md), [Open a subscription socket](docs/flows/open-a-subscription-socket.md)                                                                                                                                                                     |
| `core.unsupported`         | 405; 406 for the refusals this package sets with those statuses; a `core.unsupported` error without an explicit status answers 422 | The method is not POST; a subscription is batched or lacks the stream `Accept`; a query goes over the socket. | [Answer a GraphQL request](docs/flows/answer-a-graphql-request.md), [Check the documents of a request](docs/flows/check-the-documents-of-a-request.md), [Open a subscription socket](docs/flows/open-a-subscription-socket.md)                                                                                 |
| `core.validation`          | 422                                                                                                                                | The selection is over a limit; a document breaks the schema; an id list is too long; no operation is named.   | [Measure the selection of a request](docs/flows/measure-the-selection-of-a-request.md), [Check the documents of a request](docs/flows/check-the-documents-of-a-request.md), [Resolve a node by id](docs/flows/resolve-a-node-by-id.md), [Open a subscription socket](docs/flows/open-a-subscription-socket.md) |

<!-- src: packages/transport-graphql/src/resolve/invoke-action.ts:32-39, packages/transport-graphql/src/request/read-graphql-params.ts:31-46, packages/transport-graphql/src/mount/create-graphql-handler.ts:100-144, packages/transport-graphql/src/mount/mount-graphql.ts:44-52, packages/transport-graphql/src/subscriptions/graphql-ws-handler.ts:69-119, packages/core/src/http/status-of-error.ts:11-14 -->

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings module=graphql (written by pnpm docs:tables) -->

| Setting        | Type            | Range             | Default    | What it sets                                                              |
| -------------- | --------------- | ----------------- | ---------- | ------------------------------------------------------------------------- |
| `cors`         | list of strings | none              | `[]`       | Extra allowed origins beside the tenant's domains; the host applies them. |
| `maxBodyBytes` | integer         | `1024` or more    | `1048576`  | The most bytes of a request body.                                         |
| `websocket`    | boolean         | `true` or `false` | `false`    | Serves `graphql-transport-ws` on the path of the endpoint.                |
| `path`         | string          | none              | `/graphql` | Static option of `graphqlTransport`: where the host mounts the transport. |

<!-- src: packages/transport-graphql/src/graphql-transport.ts:14-18, packages/transport-graphql/src/graphql-config.ts:2-9, packages/transport-graphql/src/graphql-static-options.ts:2-5, packages/transport-graphql/src/mount/mount-graphql.ts:61 -->

<!-- table:end -->

A backend sets `cors`, `maxBodyBytes` and `websocket` under its `graphql` entry; `path` is a static option of `graphqlTransport`.

<!-- src: packages/transport-graphql/src/graphql-config-of.ts:6-10, packages/transport-graphql/src/graphql-transport.ts:10, packages/transport-graphql/test/graphql-ws-gate.test.ts:198 -->

### Fixed limits

| Limit                            | Value                                                  | Applies to                          |
| -------------------------------- | ------------------------------------------------------ | ----------------------------------- |
| Tokens of a request              | `5000`                                                 | The query texts of a request        |
| Levels of depth on a path        | `12`                                                   | A selection                         |
| Aliases                          | `30`                                                   | The whole request, a batch included |
| Operations                       | `20`                                                   | The whole request, a batch included |
| Cost                             | `1000`: 1 per field, 10 per connection page            | The whole request, a batch included |
| Nesting of variables             | `64` levels                                            | The `variables` of a request        |
| Ids in `nodes`                   | `100`                                                  | The `nodes` field                   |
| Validation errors in one refusal | `25`                                                   | A document that breaks the schema   |
| Ids in one loader batch          | `100`, and no more than the page maximum of the entity | References and `node` reads         |
| `Retry-After` while closing      | `1` second                                             | A request after `close` starts      |

<!-- src: packages/core/src/surface/default-selection-limits.ts:4-11, packages/transport-graphql/src/request/graphql-params-of.ts:13, packages/transport-graphql/src/schema/nodes-bound-of.ts:2, packages/transport-graphql/src/request/prepare-documents.ts:79, packages/transport-graphql/src/resolve/reference-loader.ts:13, packages/transport-graphql/src/resolve/reference-loader.ts:46, packages/transport-graphql/src/mount/mount-graphql.ts:46 -->

## Related packages

<!-- table:related package=transport-graphql (written by pnpm docs:tables) -->

| Package                                       | Relation   | What it adds here                                                                |
| --------------------------------------------- | ---------- | -------------------------------------------------------------------------------- |
| [Core](../core/README.md)                     | needs      | The invoker, the selection limits and the error taxonomy this transport runs on. |
| [HTTP transport](../transport-http/README.md) | works with | Provides the contract `httpHost`, and hosts the route and the WebSocket upgrade. |
| [Live](../live/README.md)                     | works with | The tests compose it with this module.                                           |
| [Testing](../testing/README.md)               | works with | Fixtures and the shared stream-ending cases that the tests of this package run.  |

<!-- src: packages/transport-graphql/package.json:30-45, packages/transport-graphql/test/support/graphql-conformance-app.ts:1-9, packages/transport-graphql/test/stream-endings.test.ts:23 -->

<!-- table:end -->
