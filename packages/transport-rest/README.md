# @keelwerk/transport-rest

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=transport-rest (written by pnpm docs:tables) -->

| Category     | On npm | Needs                     | Works with                                                               |
| ------------ | ------ | ------------------------- | ------------------------------------------------------------------------ |
| ◆ Transports | yes    | [Core](../core/README.md) | [HTTP transport](../transport-http/README.md), [Live](../live/README.md) |

<!-- src: packages/transport-rest/package.json:2, packages/transport-rest/package.json:29-33, packages/transport-rest/package.json:34-39 -->

<!-- table:end -->

An entry point for calls over REST: every action of an app gets a route, and the app gets an OpenAPI document and a reference page.

<!-- src: packages/transport-rest/src/build-route-table.ts:131-243, packages/transport-rest/src/openapi/emit-openapi.ts:55-120, packages/transport-rest/src/create-rest-handler.ts:88-120 -->

## Why use it

- A request body over `maxBodyBytes` is refused with 413.
- An unexpected failure answers 500, and its cause stays out of the answer.
- A wrong id prefix is a validation refusal and never reaches the action.
- A surface that REST cannot project fails at start and names the problem.
- The same surface gives the same OpenAPI document, byte for byte.

<!-- src: packages/transport-rest/test/requests-transport.test.ts:18, packages/transport-rest/test/problems.test.ts:100, packages/transport-rest/test/requests-queries.test.ts:77, packages/transport-rest/test/check.test.ts:53, packages/transport-rest/test/openapi.test.ts:24 -->

## What it adds

### Endpoints

<!-- table:endpoints package=transport-rest (written by pnpm docs:tables) -->

| Method and path                                                                                                                   | What it answers                                                                                                                     | Refusals                                                                                          |
| --------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `GET /api/<module>/<collection>` and `POST /api/<module>/<collection>/query`                                                      | A page of rows of an entity; a `GET` page carries a `Link` header with `next` and `prev`.                                           | `core.validation`, `core.malformed_request`, `core.payload_too_large`                             |
| `GET /api/<module>/<collection>/<id>` and `POST /api/<module>/<collection>/get`                                                   | The row with its `ETag`, or 304 on a matching `If-None-Match`; the `POST` form reads rows by id.                                    | `core.malformed_request`, `core.validation`, `core.not_found`                                     |
| `GET /api/<module>/<collection>/changes` and `POST /api/<module>/<collection>/query-changes`                                      | The changes of an entity since a state token.                                                                                       | `core.validation`, `core.malformed_request`, `core.payload_too_large`                             |
| `POST /api/<module>/<collection>`                                                                                                 | Creates a row: 201 with the row, its `ETag` and a `Location`.                                                                       | `core.validation`, `core.malformed_request`, `core.payload_too_large`                             |
| `PATCH /api/<module>/<collection>/<id>`, `DELETE /api/<module>/<collection>/<id>`, `POST /api/<module>/<collection>/<id>/restore` | Updates (merge patch), archives or restores a row; `If-Match` carries the expected row version.                                     | `core.malformed_request`, `core.validation`, `core.payload_too_large`                             |
| `POST /api/<module>/<collection>/set`                                                                                             | Sets rows in one call.                                                                                                              | `core.validation`, `core.malformed_request`, `core.payload_too_large`                             |
| `GET /api/<module>/<collection>/<id>/history`                                                                                     | The history of a row.                                                                                                               | `core.malformed_request`, `core.validation`                                                       |
| `GET /api/<module>/<collection>/watch` and the `GET` of a subscription                                                            | An event stream; `Last-Event-ID` or `after` resumes it.                                                                             | `core.malformed_request`, `core.live_unavailable`, `core.unsupported`, `core.validation`          |
| `<method> /api/<module>/<action>` and `<method> /api/<module>/<collection>/<id>/<action>`                                         | Runs a command, query or entity action; `GET` when its input fits a query string, `POST` otherwise, plus `QUERY` under OpenAPI 3.2. | `core.malformed_request`, `core.validation`, `core.payload_too_large`, `core.command_id_reserved` |
| `GET /api/openapi.json`                                                                                                           | The OpenAPI document of the caller's API version.                                                                                   | `core.not_found`                                                                                  |
| `GET /api/docs`                                                                                                                   | The API reference page, when the `docs` setting is on or the app runs in development.                                               | `core.not_found`                                                                                  |
| `GET /api/problems/<code>`                                                                                                        | An HTML page for one error code of the surface.                                                                                     | `core.not_found`                                                                                  |

<!-- src: packages/transport-rest/src/build-route-table.ts:43-111, packages/transport-rest/src/locate-route.ts:41-55, packages/transport-rest/src/create-rest-handler.ts:98-119, packages/transport-rest/src/encode-response.ts:128-164, packages/transport-rest/src/decode-request.ts:12-138 -->

<!-- table:end -->

`/api` is the default base path. `<collection>` is the plural, kebab-case name of the entity. The hints `rest.collection`, `rest.path` and `rest.expose` rename a collection, move a route or hide an action.

<!-- src: packages/transport-rest/src/rest-static-options.ts:2-6, packages/transport-rest/src/collection-name.ts:5-7, packages/transport-rest/src/build-route-table.ts:144-185, packages/transport-rest/test/route-table.test.ts:64 -->

### Other parts

<!-- table:parts module=rest (written by pnpm docs:tables) -->

| Part                | Kind     | Plugs into                | What it does                                                                                                                        |
| ------------------- | -------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `rest`              | module   | the app's module list     | The module id `rest`; it requires the `httpHost` contract of the deployment.                                                        |
| `restTransport`     | function | the app's module list     | Builds the module with the static options `basePath` and `openapi`.                                                                 |
| `createRestAdapter` | function | the transport module      | Builds the adapter: name `rest`, streaming `sse`, no batching, no binary.                                                           |
| `checkRestSurface`  | function | the adapter check         | Names what REST cannot project: `unsupportedShape`, `unknownError`, `cookieName`, `reservedName`, `routeConflict`, `nameCollision`. |
| `emitOpenapi`       | function | the OpenAPI file artifact | Turns a surface into one OpenAPI document.                                                                                          |
| `openapiArtifact`   | function | the adapter artifacts     | Writes the document as the file `generated/openapi/<app>/<apiVersion>.json`.                                                        |
| `OpenapiOptions`    | type     | `emitOpenapi`             | The options `basePath`, `openapi` and `resolvers`.                                                                                  |
| `RestConfig`        | type     | the backend's settings    | The per-backend settings `cors`, `docs` and `maxBodyBytes`.                                                                         |
| `RestStaticOptions` | type     | `restTransport`           | The static options `basePath` and `openapi`.                                                                                        |
| `version`           | constant | tooling                   | The version string of the package.                                                                                                  |

<!-- src: packages/transport-rest/src/index.ts:1-10, packages/transport-rest/src/rest-transport.ts:9-19, packages/transport-rest/src/create-rest-adapter.ts:13-32, packages/transport-rest/src/check/check-rest-surface.ts:12-21, packages/transport-rest/src/openapi/emit-openapi.ts:55, packages/transport-rest/src/openapi/openapi-artifact.ts:7-14, packages/transport-rest/src/openapi/openapi-options.ts:4-11, packages/transport-rest/src/rest-config.ts:2-8, packages/transport-rest/src/version.ts:1 -->

<!-- table:end -->

## Use it

Install it with `pnpm add @keelwerk/transport-rest`.

```ts
import { accounts } from '@keelwerk/module-accounts';
import { auth } from '@keelwerk/module-auth';
import { rest } from '@keelwerk/transport-rest';

export const modules = [accounts, auth, rest] as const;
```

- Listing `rest` mounts the defaults: base path `/api`, OpenAPI `3.1`. Call `restTransport({ basePath, openapi })` to change them.
- The deployment needs a host that provides `httpHost`, such as the [HTTP transport](../transport-http/README.md).
- A subscription route answers `core.live_unavailable` when the host carries no live stream.

<!-- src: examples/portal/apps/portal/src/modules.ts:1-5, packages/transport-rest/src/module.ts:4, packages/transport-rest/src/rest-transport.ts:9-19, packages/transport-rest/test/subscription-routes.test.ts:177 -->

## Flows

<!-- table:flows package=transport-rest (written by pnpm docs:tables) -->

| Flow                                                                     | Starts when                            | Endings                     |
| ------------------------------------------------------------------------ | -------------------------------------- | --------------------------- |
| [Serve a request](docs/flows/serve-a-request.md)                         | The host routes a request here         | 5: 1 ok, 2 refused, 2 other |
| [Serve a meta page](docs/flows/serve-a-meta-page.md)                     | A GET reaches a page of the mount      | 6: 3 ok, 3 refused          |
| [Serve an action route](docs/flows/serve-an-action-route.md)             | A request matches an action route      | 7: 2 ok, 3 refused, 2 other |
| [Decode a request](docs/flows/decode-a-request.md)                       | A route needs its input                | 7: 6 refused, 1 other       |
| [Read a JSON body](docs/flows/read-a-json-body.md)                       | A route reads its body                 | 6: 4 refused, 2 other       |
| [Encode an answer](docs/flows/encode-an-answer.md)                       | An invoked action succeeded            | 5: 5 ok                     |
| [Answer with a response hint](docs/flows/answer-with-a-response-hint.md) | An action has a response hint          | 5: 3 ok, 2 refused          |
| [Answer with a row](docs/flows/answer-with-a-row.md)                     | A row action succeeded                 | 5: 3 ok, 2 refused          |
| [Answer with a problem](docs/flows/answer-with-a-problem.md)             | A part raises an error                 | 5: 3 refused, 2 other       |
| [Serve a subscription](docs/flows/serve-a-subscription.md)               | A request reaches a subscription route | 7: 1 ok, 4 refused, 2 other |
| [Mount the REST transport](docs/flows/mount-the-rest-transport.md)       | The runtime mounts the REST module     | 3: 1 ok, 2 other            |
| [Check a surface for REST](docs/flows/check-a-surface-for-rest.md)       | A caller checks a surface              | 8: 1 ok, 7 other            |
| [Emit an OpenAPI document](docs/flows/emit-an-openapi-document.md)       | A caller emits a document              | 3: 1 ok, 2 other            |

<!-- src: packages/transport-rest/src/create-rest-handler.ts:151-202, packages/transport-rest/src/mount-surface.ts:20-54 -->

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=rest (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- src: packages/transport-rest/src/rest-transport.ts:10-18 -->

<!-- table:end -->

<!-- table:error-codes package=transport-rest (written by pnpm docs:tables) -->

| Code                       | HTTP | When                                                                                                   | Flows                                                                                                                                                                                                                            |
| -------------------------- | ---- | ------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.command_id_reserved` | 422  | The `Idempotency-Key` starts with the prefix the kernel reserves.                                      | [Serve an action route](docs/flows/serve-an-action-route.md)                                                                                                                                                                     |
| `core.internal`            | 500  | An error is no keelwerk error; a hint's output member is missing; a row route has no entity.           | [Answer with a problem](docs/flows/answer-with-a-problem.md); [Answer with a response hint](docs/flows/answer-with-a-response-hint.md); [Answer with a row](docs/flows/answer-with-a-row.md)                                     |
| `core.live_unavailable`    | 503  | A subscription is asked for an event stream and the host carries none.                                 | [Serve a subscription](docs/flows/serve-a-subscription.md)                                                                                                                                                                       |
| `core.malformed_request`   | 400  | `If-Match`, `Idempotency-Key`, the path id or the body is malformed; a subscription is opened wrongly. | [Decode a request](docs/flows/decode-a-request.md); [Read a JSON body](docs/flows/read-a-json-body.md); [Serve a subscription](docs/flows/serve-a-subscription.md); [Serve an action route](docs/flows/serve-an-action-route.md) |
| `core.not_found`           | 404  | No route; no problem page, document or reference page; a single get finds no row.                      | [Answer with a row](docs/flows/answer-with-a-row.md); [Serve a meta page](docs/flows/serve-a-meta-page.md); [Serve a request](docs/flows/serve-a-request.md)                                                                     |
| `core.payload_too_large`   | 413  | The request body is over `maxBodyBytes`.                                                               | [Read a JSON body](docs/flows/read-a-json-body.md)                                                                                                                                                                               |
| `core.quota_exceeded`      | 429  | The error is `core.quota_exceeded`; the answer has no `Retry-After`.                                   | [Answer with a problem](docs/flows/answer-with-a-problem.md)                                                                                                                                                                     |
| `core.unauthenticated`     | 401  | An error of kind `unauthenticated` is answered with `WWW-Authenticate`.                                | [Answer with a problem](docs/flows/answer-with-a-problem.md)                                                                                                                                                                     |
| `core.unavailable`         | 503  | The mount is closing: "The API is shutting down."                                                      | [Serve a request](docs/flows/serve-a-request.md)                                                                                                                                                                                 |
| `core.unsupported`         | 422  | The input of a subscription is a foreign schema.                                                       | [Serve a subscription](docs/flows/serve-a-subscription.md)                                                                                                                                                                       |
| `core.validation`          | 422  | The path id has the wrong prefix; the query string or the body does not fit.                           | [Decode a request](docs/flows/decode-a-request.md)                                                                                                                                                                               |

<!-- src: packages/transport-rest/src/idempotency-key.ts:8-21, packages/transport-rest/src/encode-response.ts:35-107, packages/transport-rest/src/create-rest-handler.ts:98-200, packages/transport-rest/src/read-json-body.ts:13-37, packages/transport-rest/src/in-flight-handler.ts:18-26, packages/transport-rest/src/subscriptions/serve-subscription.ts:29-40, packages/transport-rest/src/subscriptions/subscription-input-of.ts:19-24, packages/transport-rest/src/problem-details.ts:21-50, packages/transport-rest/src/decode-request.ts:12-93 -->

<!-- table:end -->

The endings every call shares, such as `core.validation`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings module=rest (written by pnpm docs:tables) -->

| Setting        | Type            | Range             | Default   | What it sets                                                              |
| -------------- | --------------- | ----------------- | --------- | ------------------------------------------------------------------------- |
| `cors`         | list of strings | none              | `[]`      | Extra allowed origins beside the tenant's domains; the host applies them. |
| `docs`         | boolean         | `true` or `false` | `false`   | Turns the API reference page on; development always serves it.            |
| `maxBodyBytes` | integer         | `1024` and up     | `1048576` | The most bytes of a request body.                                         |

<!-- src: packages/transport-rest/src/rest-transport.ts:14-16, packages/transport-rest/src/rest-config.ts:2-8 -->

<!-- table:end -->

A backend sets them under the key `rest` of its settings, such as `config: { rest: { maxBodyBytes: 1024 } }`; a backend without that key gets the defaults. Static options shape the mount only:

- `basePath`: where the host routes the transport; default `/api`.
- `openapi`: `3.1` (default) or `3.2`; `3.2` adds `QUERY` operations.

<!-- src: packages/transport-rest/test/config.test.ts:10-12, packages/transport-rest/test/config.test.ts:35, packages/transport-rest/src/rest-static-options.ts:2-6 -->

### Fixed limits

| Limit                             | Value                        | Applies to                                          |
| --------------------------------- | ---------------------------- | --------------------------------------------------- |
| Rendered OpenAPI documents cached | `64` per mount               | the `openapi.json` page                             |
| `Prefer: wait`                    | `60` seconds at most         | commands                                            |
| Wait named in a shutdown refusal  | `1` second                   | requests that arrive after the mount starts closing |
| Accepted `Idempotency-Key` forms  | UUID version 4 or 7, or ULID | commands                                            |

<!-- src: packages/transport-rest/src/openapi-documents.ts:4, packages/transport-rest/src/prefer-header.ts:20, packages/transport-rest/src/in-flight-handler.ts:20, packages/transport-rest/src/idempotency-key.ts:15-18 -->

## Related packages

<!-- table:related package=transport-rest (written by pnpm docs:tables) -->

| Package                                       | Relation   | What it adds here                                                                     |
| --------------------------------------------- | ---------- | ------------------------------------------------------------------------------------- |
| [Core](../core/README.md)                     | needs      | The invoker that runs every action, and the surface this package projects to routes.  |
| [HTTP transport](../transport-http/README.md) | works with | The host that provides the `httpHost` contract and routes requests to the REST mount. |
| [Live](../live/README.md)                     | works with | Mounted beside this package in the tests of subscription routes.                      |

<!-- src: packages/transport-rest/package.json:29-39, packages/transport-rest/src/rest-transport.ts:12, packages/transport-rest/test/subscription-routes.test.ts:177 -->

<!-- table:end -->
