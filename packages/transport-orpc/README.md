# @keelwerk/transport-orpc

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=transport-orpc (written by pnpm docs:tables) -->

| Category     | On npm | Needs                     | Works with                                    |
| ------------ | ------ | ------------------------- | --------------------------------------------- |
| ◆ Transports | no     | [Core](../core/README.md) | [HTTP transport](../transport-http/README.md) |

<!-- src: packages/transport-orpc/package.json:4, packages/transport-orpc/package.json:28-32, packages/transport-orpc/src/orpc-transport.ts:13 -->

<!-- table:end -->

An entry point for calls over oRPC: every action of an app becomes a typed procedure, with an optional OpenAPI route beside it.

<!-- src: packages/transport-orpc/src/router/build-orpc-router.ts:18-36, packages/transport-orpc/src/mount/mount-orpc.ts:61-70 -->

## Why use it

- A request body over `maxBodyBytes` is refused with 413 and is never read further.
- An internal error is logged once, and its cause stays out of the answer.
- A failed call carries none of the success headers and sets no cookie.
- A reset is the last frame of a subscription; nothing the source yields after it goes out.
- A surface oRPC cannot project fails the start and names the problem.

<!-- src: packages/transport-orpc/test/body-bound.test.ts:138, packages/transport-orpc/test/errors.test.ts:133, packages/transport-orpc/test/response-after-failure.test.ts:98, packages/transport-orpc/test/reset-event-id.test.ts:72, packages/transport-orpc/test/check.test.ts:33 -->

## What it adds

### Endpoints

<!-- table:endpoints package=transport-orpc (written by pnpm docs:tables) -->

| Method and path                                                            | What it answers                                                                                                                        | Refusals                                                                                                                                |
| -------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `POST /orpc/<module>/<action>` and `POST /orpc/<module>/<entity>/<action>` | Runs a query or a command and answers its output in oRPC's own types; a command accepted as asynchronous answers its receipt with 202. | `core.malformed_request`, `core.validation`, `core.command_id_reserved`, `core.payload_too_large`, `core.not_found`, `core.unavailable` |
| `POST /orpc/<module>/<action>` of a subscription                           | Opens an event stream of items and control frames; `Last-Event-ID` resumes it.                                                         | `core.malformed_request`, `core.validation`, `core.payload_too_large`, `core.unavailable`                                               |
| `POST <openapi>/<module>/<action>`                                         | Runs the same action and answers plain JSON; present only when the `openapi` option is set.                                            | `core.malformed_request`, `core.validation`, `core.not_found`, `core.unavailable`                                                       |
| `GET <openapi>/openapi.json`                                               | The OpenAPI document of the caller's API version; present only when the `openapi` option is set.                                       | `core.not_found`, `core.unavailable`                                                                                                    |

<!-- src: packages/transport-orpc/src/router/orpc-path-of.ts:7-16, packages/transport-orpc/src/mount/mount-orpc.ts:61-70, packages/transport-orpc/src/mount/create-orpc-handler.ts:81-95, packages/transport-orpc/src/router/invoke-procedure.ts:75-101, packages/transport-orpc/src/router/subscribe-procedure.ts:65-113, packages/transport-orpc/src/openapi/orpc-openapi-document.ts:8-22 -->

<!-- table:end -->

`<module>` is the module id in lower camel case, or `app` for an app action. A method other than `POST` on a procedure answers `core.unsupported` with 405.

<!-- src: packages/transport-orpc/src/router/orpc-path-of.ts:10-16, packages/transport-orpc/src/errors/keelwerk-errors-interceptor.ts:42-46 -->

### Other parts

<!-- table:parts module=orpc (written by pnpm docs:tables) -->

| Part                  | Kind     | Plugs into              | What it does                                                                                       |
| --------------------- | -------- | ----------------------- | -------------------------------------------------------------------------------------------------- |
| `orpc`                | module   | the app's module list   | The module id `orpc`; it requires the `httpHost` contract of the deployment.                       |
| `orpcTransport`       | function | the app's module list   | Builds the module with static options `path`, `serializer` and `openapi`.                          |
| `createOrpcAdapter`   | function | the transport module    | Builds the adapter: name `orpc`, streaming `sse`, no batching, no binary.                          |
| `checkOrpcSurface`    | function | the adapter check       | Names what oRPC cannot project: `unsupportedShape`, `unknownError`, `nameCollision`, `cookieName`. |
| type fragment         | artifact | `keelwerk.generated.ts` | Writes `OrpcRouter`, the typed client tree of the app, per serialiser.                             |
| `OrpcRouterOf`        | type     | `@orpc/client`          | The typed client tree of an app: `createORPCClient<OrpcRouterOf<App>>(link)`.                      |
| `orpcOpenapiDocument` | function | the `openapi` option    | Writes the OpenAPI document of one surface.                                                        |
| `orpcJsonSerializers` | constant | an oRPC client link     | Carries instants, dates and bytes over oRPC's JSON; pass it as `customJsonSerializers`.            |
| `OrpcStreamItem`      | type     | subscription clients    | One item `{ data, id? }`; a control frame never has `data`.                                        |

<!-- src: packages/transport-orpc/src/orpc-transport.ts:10-19, packages/transport-orpc/src/create-orpc-adapter.ts:14-24, packages/transport-orpc/src/check/check-orpc-surface.ts:14-100, packages/transport-orpc/src/orpc-fragment.ts:8-17, packages/transport-orpc/src/orpc-router-of.ts:79-85, packages/transport-orpc/src/openapi/orpc-openapi-document.ts:12-22, packages/transport-orpc/src/wire/orpc-json-serializers.ts:26-49, packages/transport-orpc/src/orpc-stream-item.ts:7-10, packages/transport-orpc/test/client.test.ts:21-30 -->

<!-- table:end -->

## Use it

This package is not published to npm; apps in this repository use it from the workspace.

```ts
import { defineApp } from '@keelwerk/core';
import { orpcTransport } from '@keelwerk/transport-orpc';

export const app = defineApp({
  id: 'bodyless',
  modules: [orpcTransport({ openapi: '/orpc-openapi' })],
});
```

- Listing `orpc` instead of `orpcTransport(...)` mounts the defaults: path `/orpc`, serialiser `orpc`, no OpenAPI route.
- The deployment needs a host that provides `httpHost`, such as the [HTTP transport](../transport-http/README.md).
- A client built with `createORPCClient<OrpcRouterOf<App>>` and `orpcJsonSerializers` reads instants and dates as Temporal values.

<!-- src: examples/portal/apps/portal/test/post-without-body.test.ts:21-24, packages/transport-orpc/src/module.ts:5, packages/transport-orpc/src/orpc-transport.ts:13, packages/transport-orpc/test/client.test.ts:21-30, packages/transport-orpc/test/client.test.ts:32 -->

## Flows

<!-- table:flows package=transport-orpc (written by pnpm docs:tables) -->

| Flow                                                                                 | Starts when                                 | Endings                     |
| ------------------------------------------------------------------------------------ | ------------------------------------------- | --------------------------- |
| [Answer an oRPC request](docs/flows/answer-an-orpc-request.md)                       | The host routes a request to the oRPC mount | 8: 3 ok, 4 refused, 1 other |
| [Call a query or command](docs/flows/call-a-query-or-command.md)                     | A procedure of a query or command runs      | 7: 2 ok, 3 refused, 2 other |
| [Check the command id of a command](docs/flows/check-the-command-id-of-a-command.md) | A command procedure reads its command id    | 3: 2 refused, 1 other       |
| [Open a subscription](docs/flows/open-a-subscription.md)                             | A procedure of a subscription runs          | 7: 2 ok, 2 refused, 3 other |
| [Map an error to the wire](docs/flows/map-an-error-to-the-wire.md)                   | An error leaves a procedure or oRPC         | 6: 5 refused, 1 other       |
| [Mount the oRPC transport](docs/flows/mount-the-orpc-transport.md)                   | The host mounts the transport at start      | 5: 5 other                  |

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=orpc (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- src: packages/transport-orpc/src/orpc-transport.ts:10-19 -->

<!-- table:end -->

<!-- table:error-codes package=transport-orpc (written by pnpm docs:tables) -->

| Code                       | HTTP | When                                                                                                     | Flows                                                                                                                                                                                                                                                                                |
| -------------------------- | ---- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `core.command_id_reserved` | 422  | The `Idempotency-Key` begins with the reserved prefix `kernel:`.                                         | [Check the command id of a command](docs/flows/check-the-command-id-of-a-command.md)                                                                                                                                                                                                 |
| `core.internal`            | 500  | The output does not fit its field node; any other error that is not in the taxonomy.                     | [Call a query or command](docs/flows/call-a-query-or-command.md); [Map an error to the wire](docs/flows/map-an-error-to-the-wire.md)                                                                                                                                                 |
| `core.malformed_request`   | 400  | The input holds a value only oRPC revives; the `Idempotency-Key` is no id; oRPC cannot read the request. | [Call a query or command](docs/flows/call-a-query-or-command.md); [Check the command id of a command](docs/flows/check-the-command-id-of-a-command.md); [Map an error to the wire](docs/flows/map-an-error-to-the-wire.md); [Open a subscription](docs/flows/open-a-subscription.md) |
| `core.not_found`           | 404  | The API version has no handler for the route; no procedure sits at the path.                             | [Answer an oRPC request](docs/flows/answer-an-orpc-request.md); [Map an error to the wire](docs/flows/map-an-error-to-the-wire.md)                                                                                                                                                   |
| `core.payload_too_large`   | 413  | The request body is over `maxBodyBytes`.                                                                 | [Answer an oRPC request](docs/flows/answer-an-orpc-request.md)                                                                                                                                                                                                                       |
| `core.unavailable`         | 503  | The mount is closing: "The API is shutting down."                                                        | [Answer an oRPC request](docs/flows/answer-an-orpc-request.md)                                                                                                                                                                                                                       |
| `core.unsupported`         | 405  | A method other than `POST` reaches a procedure.                                                          | [Map an error to the wire](docs/flows/map-an-error-to-the-wire.md)                                                                                                                                                                                                                   |
| `core.validation`          | 422  | The input does not fit its schema.                                                                       | [Call a query or command](docs/flows/call-a-query-or-command.md); [Open a subscription](docs/flows/open-a-subscription.md)                                                                                                                                                           |

<!-- src: packages/transport-orpc/src/router/invoke-procedure.ts:27-31, packages/transport-orpc/src/router/invoke-procedure.ts:63-64, packages/transport-orpc/src/mount/create-orpc-handler.ts:92-95, packages/transport-orpc/src/mount/create-orpc-handler.ts:118-123, packages/transport-orpc/src/mount/mount-orpc.ts:38-49, packages/transport-orpc/src/errors/keelwerk-errors-interceptor.ts:40-56, packages/core/src/ids/refuse-reserved-command-id.ts:13-18 -->

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings module=orpc (written by pnpm docs:tables) -->

| Setting        | Type            | Range         | Default   | What it sets                                                              |
| -------------- | --------------- | ------------- | --------- | ------------------------------------------------------------------------- |
| `cors`         | list of strings | none          | `[]`      | Extra allowed origins beside the tenant's domains; the host applies them. |
| `maxBodyBytes` | integer         | `1024` and up | `1048576` | The most bytes of a request body.                                         |

<!-- src: packages/transport-orpc/src/orpc-transport.ts:15-16, packages/transport-orpc/src/orpc-config.ts:3-6 -->

<!-- table:end -->

A backend sets them under the key `orpc` of its settings, such as `config: { orpc: { cors: [] } }`; a backend without that key gets the defaults. Static options shape the mount only:

- `path`: where the RPC handler is mounted; default `/orpc`.
- `serializer`: `orpc` (default) or `json`, the plain JSON of the wire.
- `openapi`: the prefix of the OpenAPI route; absent, no OpenAPI route is mounted.

<!-- src: packages/transport-orpc/test/client.test.ts:15-17, packages/transport-orpc/src/orpc-config-of.ts:11-24, packages/transport-orpc/src/orpc-static-options.ts:2-8, packages/transport-orpc/test/cors-default.test.ts:32 -->

### Fixed limits

| Limit                            | Value                        | Applies to                                          |
| -------------------------------- | ---------------------------- | --------------------------------------------------- |
| Wait named in a shutdown refusal | `1` second                   | requests that arrive after the mount starts closing |
| Accepted `Idempotency-Key` forms | UUID version 4 or 7, or ULID | commands                                            |

<!-- src: packages/transport-orpc/src/mount/mount-orpc.ts:38-41, packages/transport-orpc/src/router/invoke-procedure.ts:23-34 -->

## Related packages

<!-- table:related package=transport-orpc (written by pnpm docs:tables) -->

| Package                                       | Relation   | What it adds here                                                                        |
| --------------------------------------------- | ---------- | ---------------------------------------------------------------------------------------- |
| [Core](../core/README.md)                     | needs      | The invoker that runs every action, and the surface this package projects to procedures. |
| [HTTP transport](../transport-http/README.md) | works with | The host that provides the `httpHost` contract and routes requests to the oRPC mount.    |
| [Live](../live/README.md)                     | works with | Mounted beside this package in the tests of subscriptions.                               |

<!-- src: packages/transport-orpc/package.json:28-44, packages/transport-orpc/test/subscriptions.test.ts:119 -->

<!-- table:end -->
