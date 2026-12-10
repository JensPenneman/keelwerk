# @keelwerk/transport-trpc

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=transport-trpc (written by pnpm docs:tables) -->

| Category     | On npm | Needs                     | Works with                                                               |
| ------------ | ------ | ------------------------- | ------------------------------------------------------------------------ |
| ◆ Transports | no     | [Core](../core/README.md) | [HTTP transport](../transport-http/README.md), [Live](../live/README.md) |

<!-- src: packages/transport-trpc/package.json:4, packages/transport-trpc/package.json:28-40, packages/transport-trpc/src/trpc-transport.ts:11-13 -->

<!-- table:end -->

An entry point for calls over tRPC: every action of an app becomes a typed procedure, with subscriptions over server-sent events or a WebSocket.

<!-- src: packages/transport-trpc/src/router/build-trpc-router.ts:85-99, packages/transport-trpc/src/create-trpc-adapter.ts:16-23 -->

## Why use it

- A request body over `maxBodyBytes` is refused with 413, and a socket message over it closes the socket.
- An internal error is logged once, and its cause stays out of the answer.
- A subscription resumes from its state token, and the items dropped meanwhile arrive once.
- A command over a socket runs nothing: it is refused with `core.unsupported`.
- A surface tRPC cannot carry fails the start and names the problem.

<!-- src: packages/transport-trpc/test/router.test.ts:83, packages/transport-trpc/test/socket-limits.test.ts:15, packages/transport-trpc/test/errors.test.ts:100, packages/transport-trpc/test/subscriptions-frames.test.ts:109, packages/transport-trpc/test/socket-handler.test.ts:100, packages/transport-trpc/test/check.test.ts:187 -->

## What it adds

### Endpoints

<!-- table:endpoints package=transport-trpc (written by pnpm docs:tables) -->

| Method and path                           | What it answers                                                                                                                                  | Refusals                                                                                                              |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------- |
| `GET /trpc/<procedure>` of a query        | Runs the query and answers its output; a batch names several procedures with commas and `batch=1`.                                               | `core.malformed_request`, `core.payload_too_large`, `core.not_found`, `core.unsupported`, `core.unavailable`          |
| `POST /trpc/<procedure>` of a command     | Runs the command and answers its output; a command accepted as asynchronous answers its receipt with 200, and Preference-Applied: respond-async. | `core.malformed_request`, `core.command_id_reserved`, `core.validation`, `core.payload_too_large`, `core.unavailable` |
| `GET /trpc/<procedure>` of a subscription | Opens an event stream of items and control frames; `Last-Event-ID` resumes it.                                                                   | `core.unsupported`, `core.validation`, `core.unavailable`                                                             |
| `GET /trpc` upgraded to a WebSocket       | Serves queries and subscriptions on the subprotocol `keelwerk.trpc.v1`; only a backend with `websocket` on serves it.                            | `core.not_found`, `core.unsupported`, `core.csrf`                                                                     |

<!-- src: packages/transport-trpc/src/router/trpc-path-of.ts:8-19, packages/transport-trpc/src/router/build-trpc-router.ts:85-98, packages/transport-trpc/src/mount/mount-trpc.ts:50-55, packages/transport-trpc/src/mount/create-trpc-handler.ts:111-146, packages/transport-trpc/src/socket/trpc-ws-handler.ts:32-35, packages/transport-trpc/test/router.test.ts:61, packages/transport-trpc/test/trpc-ws-gate.test.ts:47, packages/transport-trpc/test/trpc-ws-gate.test.ts:59 -->

<!-- table:end -->

`<procedure>` is `<module>.<name>`, `<module>.<entity>.<name>` or `app.<name>`, with the module id in lower camel case. A method that does not fit the procedure type, such as `POST` to a query, answers `core.unsupported` with 405.

<!-- src: packages/transport-trpc/src/router/trpc-path-of.ts:8-19, packages/transport-trpc/src/errors/keelwerk-error-of-trpc.ts:18-20, packages/transport-trpc/test/router.test.ts:61 -->

### Other parts

<!-- table:parts module=trpc (written by pnpm docs:tables) -->

| Part                                            | Kind     | Plugs into                      | What it does                                                                                                       |
| ----------------------------------------------- | -------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `trpc`                                          | module   | the app's module list           | The module id `trpc`; it requires the `httpHost` contract of the deployment.                                       |
| `trpcTransport`                                 | function | the app's module list           | Builds the module with static options `path` and `transformer`.                                                    |
| `createTrpcAdapter`                             | function | the transport module            | Builds the adapter: name `trpc`, streaming `sse` and `websocket`, batching, no binary.                             |
| `checkTrpcSurface`                              | function | the adapter check               | Names what tRPC cannot carry: `unsupportedShape`, `cookieName`, `reservedName`, `nameCollision`.                   |
| `buildTrpcRouter`                               | function | the mount                       | Builds the router of one surface; throws a `TypeError` on the first problem.                                       |
| type fragment                                   | artifact | `keelwerk.generated.ts`         | Writes `TrpcRouter`, the typed router of the app, for the chosen transformer.                                      |
| `TrpcRouterOf`                                  | type     | `@trpc/client`                  | The router type of an app: `createTRPCClient<TrpcRouterOf<App>>`.                                                  |
| `trpcWebSocket`                                 | function | `createWSClient`                | Wraps a WebSocket class so it always offers the subprotocol `keelwerk.trpc.v1`.                                    |
| `keelwerkSuperjson`                             | function | a tRPC client link              | Carries instants, dates and bytes over superjson; pass it as the `transformer` of every link.                      |
| `TrpcFrame`, `TrpcStreamItem`, `TrpcErrorShape` | types    | subscription and error handling | One subscription message as a client reads it, one item `{ data, id? }`, and the error shape with `data.keelwerk`. |

<!-- src: packages/transport-trpc/src/trpc-transport.ts:10-20, packages/transport-trpc/src/create-trpc-adapter.ts:13-24, packages/transport-trpc/src/check/check-trpc-surface.ts:152-171, packages/transport-trpc/src/router/build-trpc-router.ts:44-54, packages/transport-trpc/src/fragment/trpc-router-fragment.ts:9-19, packages/transport-trpc/src/types/trpc-router-of.ts:109-112, packages/transport-trpc/src/client/trpc-web-socket.ts:31-37, packages/transport-trpc/src/transformer/keelwerk-superjson.ts:10-39, packages/transport-trpc/src/types/trpc-frame.ts:14-17, packages/transport-trpc/src/types/trpc-stream-item.ts:1, packages/transport-trpc/src/errors/trpc-error-shape.ts:4-8 -->

<!-- table:end -->

## Use it

This package is not published to npm; apps in this repository use it from the workspace.

```ts
import { defineApp } from '@keelwerk/core';
import { trpc } from '@keelwerk/transport-trpc';

export const app = defineApp({
  id: 'bodyless',
  modules: [trpc],
});
```

- Listing `trpc` mounts the defaults: path `/trpc`, transformer `superjson`. `trpcTransport({ path, transformer })` sets them.
- The deployment needs a host that provides `httpHost`, such as the [HTTP transport](../transport-http/README.md).
- A client passes `keelwerkSuperjson()` as the `transformer` of every link, and `trpcWebSocket(WebSocket)` to `createWSClient`.

<!-- src: examples/portal/apps/portal/test/post-without-body.test.ts:21-24, packages/transport-trpc/src/module.ts:5, packages/transport-trpc/src/trpc-transport.ts:10-13, packages/transport-trpc/src/trpc-static-options.ts:2-7, packages/transport-trpc/test/trpc-web-socket.test.ts:25, packages/transport-trpc/test/trpc-client.test.ts:11 -->

## Flows

<!-- table:flows package=transport-trpc (written by pnpm docs:tables) -->

| Flow                                                                                 | Starts when                                 | Endings                     |
| ------------------------------------------------------------------------------------ | ------------------------------------------- | --------------------------- |
| [Answer a tRPC request](docs/flows/answer-a-trpc-request.md)                         | The host routes a request to the tRPC mount | 4: 2 ok, 2 other            |
| [Gate a tRPC request](docs/flows/gate-a-trpc-request.md)                             | A request reaches the tRPC route            | 8: 6 refused, 2 other       |
| [Call a query or command](docs/flows/call-a-query-or-command.md)                     | A procedure of a query or command runs      | 7: 2 ok, 2 refused, 3 other |
| [Check the command id of a command](docs/flows/check-the-command-id-of-a-command.md) | A command procedure reads its command id    | 3: 2 refused, 1 other       |
| [Stream a subscription](docs/flows/stream-a-subscription.md)                         | A procedure of a subscription runs          | 5: 1 ok, 1 refused, 3 other |
| [Open a tRPC WebSocket](docs/flows/open-a-trpc-websocket.md)                         | A client upgrades a socket on the tRPC path | 6: 1 refused, 5 other       |
| [Receive a socket message](docs/flows/receive-a-socket-message.md)                   | A text message reaches the socket           | 3: 2 refused, 1 other       |
| [Admit a socket call](docs/flows/admit-a-socket-call.md)                             | A call runs on a tRPC socket                | 5: 4 refused, 1 other       |
| [Check a surface for tRPC](docs/flows/check-a-surface-for-trpc.md)                   | A surface is checked for tRPC               | 5: 1 ok, 4 other            |

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=trpc (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- src: packages/transport-trpc/src/trpc-transport.ts:10-20 -->

<!-- table:end -->

<!-- table:error-codes package=transport-trpc (written by pnpm docs:tables) -->

| Code                       | HTTP                                                                                                                                   | When                                                                                                                   | Flows                                                                                                                                                                                    |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.command_id_reserved` | 400                                                                                                                                    | The `Idempotency-Key` begins with the reserved prefix `kernel:`.                                                       | [Check the command id of a command](docs/flows/check-the-command-id-of-a-command.md)                                                                                                     |
| `core.internal`            | 500                                                                                                                                    | The output does not fit its field node.                                                                                | [Call a query or command](docs/flows/call-a-query-or-command.md)                                                                                                                         |
| `core.malformed_request`   | 400                                                                                                                                    | The `Idempotency-Key` is no id, or names a request of several calls; `Prefer: respond-async` comes with several calls. | [Check the command id of a command](docs/flows/check-the-command-id-of-a-command.md); [Gate a tRPC request](docs/flows/gate-a-trpc-request.md)                                           |
| `core.not_found`           | 404                                                                                                                                    | No procedure sits at the path; the backend has `websocket` off.                                                        | [Gate a tRPC request](docs/flows/gate-a-trpc-request.md); [Open a tRPC WebSocket](docs/flows/open-a-trpc-websocket.md)                                                                   |
| `core.payload_too_large`   | 413                                                                                                                                    | A request body is over `maxBodyBytes`; a socket message over it closes 4400.                                           | [Gate a tRPC request](docs/flows/gate-a-trpc-request.md); [Receive a socket message](docs/flows/receive-a-socket-message.md)                                                             |
| `core.quota_exceeded`      | none                                                                                                                                   | The queue of a socket before its session opens passes its bound; the socket closes 4429.                               | [Receive a socket message](docs/flows/receive-a-socket-message.md)                                                                                                                       |
| `core.unavailable`         | 503                                                                                                                                    | The mount is closing, or the session of a socket no longer holds.                                                      | [Admit a socket call](docs/flows/admit-a-socket-call.md); [Gate a tRPC request](docs/flows/gate-a-trpc-request.md)                                                                       |
| `core.unsupported`         | 406 for a subscription the gate refuses (405 for a method the procedure does not take; 422 for a command or cookie action on a socket) | A subscription is in a batch or lacks `Accept: text/event-stream`; a command or cookie action runs on a socket.        | [Admit a socket call](docs/flows/admit-a-socket-call.md); [Gate a tRPC request](docs/flows/gate-a-trpc-request.md)                                                                       |
| `core.validation`          | 400                                                                                                                                    | The URL holds `connectionParams`; an input does not decode.                                                            | [Call a query or command](docs/flows/call-a-query-or-command.md); [Gate a tRPC request](docs/flows/gate-a-trpc-request.md); [Stream a subscription](docs/flows/stream-a-subscription.md) |

<!-- src: packages/core/src/ids/refuse-reserved-command-id.ts:13-18, packages/transport-trpc/src/router/invoke-procedure.ts:43-49, packages/transport-trpc/src/router/invoke-procedure.ts:89-92, packages/transport-trpc/src/mount/trpc-command-options-of.ts:16-28, packages/transport-trpc/src/mount/create-trpc-handler.ts:111-146, packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:43-65, packages/transport-trpc/src/socket/admit-socket-call.ts:17-30, packages/transport-trpc/src/socket/trpc-ws-handler.ts:32-35 -->

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings module=trpc (written by pnpm docs:tables) -->

| Setting        | Type            | Range         | Default   | What it sets                                                              |
| -------------- | --------------- | ------------- | --------- | ------------------------------------------------------------------------- |
| `cors`         | list of strings | none          | `[]`      | Extra allowed origins beside the tenant's domains; the host applies them. |
| `maxBodyBytes` | integer         | `1024` and up | `1048576` | The most bytes of a request body or of one socket message.                |
| `websocket`    | boolean         | none          | `false`   | Whether the backend serves `keelwerk.trpc.v1` on the mount path.          |

<!-- src: packages/transport-trpc/src/trpc-transport.ts:15-17, packages/transport-trpc/src/trpc-config.ts:2-8 -->

<!-- table:end -->

A backend sets them under the key `trpc` of its settings, such as `config: { trpc: { cors: [] } }`; a backend without that key gets the defaults. Static options shape the mount only:

- `path`: where the host mounts the transport; default `/trpc`.
- `transformer`: `superjson` (default) or `json`, the plain wire; `json` also types the router as `TrpcRouterOf<App, false>`.

<!-- src: examples/portal/apps/portal/test/post-without-body.test.ts:28-33, packages/transport-trpc/src/trpc-config-of.ts:10-27, packages/transport-trpc/src/trpc-static-options.ts:2-7, packages/transport-trpc/src/fragment/trpc-router-fragment.ts:12-18 -->

### Fixed limits

| Limit                                 | Value                                                                | Applies to                                                           |
| ------------------------------------- | -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| Calls in one batch                    | `20`                                                                 | a batch request, and one message of a socket                         |
| Server-sent event ping                | every `15000` ms                                                     | a subscription stream                                                |
| Server-sent event maximum duration    | `86400000` ms                                                        | a subscription stream                                                |
| Wait named in a shutdown refusal      | `1` second                                                           | requests and socket calls that arrive after the mount starts closing |
| Accepted `Idempotency-Key` forms      | UUID version 4 or 7, or ULID                                         | commands                                                             |
| Queue before a socket's session opens | `4` times the smaller of `maxBodyBytes` and the host's message bound | a socket                                                             |
| Subprotocol                           | `keelwerk.trpc.v1`                                                   | the WebSocket endpoint                                               |

<!-- src: packages/transport-trpc/src/mount/create-trpc-handler.ts:160, packages/transport-trpc/src/socket/trpc-ws-handler.ts:58, packages/transport-trpc/src/router/build-trpc-router.ts:82, packages/transport-trpc/src/mount/create-trpc-handler.ts:112, packages/transport-trpc/src/router/invoke-procedure.ts:43-44, packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:6, packages/transport-trpc/src/socket/trpc-ws-bridge-of.ts:63, packages/transport-trpc/src/socket/trpc-subprotocol.ts:2 -->

## Related packages

<!-- table:related package=transport-trpc (written by pnpm docs:tables) -->

| Package                                       | Relation   | What it adds here                                                                                           |
| --------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------------- |
| [Core](../core/README.md)                     | needs      | The invoker that runs every action, and the surface this package projects to procedures.                    |
| [HTTP transport](../transport-http/README.md) | works with | The host that provides the `httpHost` contract, routes requests to the tRPC mount and protects its sockets. |
| [Live](../live/README.md)                     | works with | Mounted beside this package in the tests of subscriptions.                                                  |

<!-- src: packages/transport-trpc/package.json:28-40, packages/transport-trpc/src/trpc-transport.ts:11-13, packages/transport-trpc/src/socket/trpc-ws-handler.ts:14-29, packages/transport-trpc/test/trpc-client.test.ts:11 -->

<!-- table:end -->
