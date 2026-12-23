# @keelwerk/transport-http

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=transport-http (written by pnpm docs:tables) -->

| Category     | On npm | Needs                     | Works with |
| ------------ | ------ | ------------------------- | ---------- |
| ◆ Transports | yes    | [Core](../core/README.md) | none       |

<!-- src: packages/transport-http/package.json:8-19, packages/transport-http/package.json:29-34, packages/transport-http/src/http-host.ts:18 -->

<!-- table:end -->

The deployment's HTTP host: it serves the invocation protocol, health and readiness probes, server-sent event streams and live WebSockets, and mounts the routes of other transports.

<!-- src: packages/transport-http/src/http-host.ts:9-22, packages/transport-http/src/serve-request.ts:46-83 -->

## Why use it

- A request body above `maxBodyBytes` is refused with 413, whether its length is declared or streamed.
- A cookie request that changes state, or opens a stream, needs an allowed origin; bearer and ticket requests are exempt.
- A stop lets requests in flight finish, then refuses new ones with 503.
- The host refuses a mount prefix that overlaps another prefix of the app, or lies under `/_keelwerk`.
- A stream the host ends at its time limit closes cleanly and frees its slot.

<!-- src: packages/transport-http/test/errors.test.ts:197, packages/transport-http/test/subscribe-origin.test.ts:45, packages/transport-http/test/lifecycle.test.ts:8, packages/transport-http/test/mounts.test.ts:23, packages/transport-http/test/mounted-stream-life.test.ts:23 -->

## What it adds

### Endpoints

<!-- table:endpoints package=transport-http -->

| Method and path                                                  | What it answers                                                                                    | Refusals                                                                                                                                         |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `POST /_keelwerk/v1/invoke`                                      | Runs one action: 200 with the value, or 202 with the receipt of an accepted asynchronous command.  | `core.malformed_request`, `core.payload_too_large`, `core.unsupported` (405 for another method)                                                  |
| `POST /_keelwerk/v1/batch`                                       | Runs up to 20 invocations in order; each answers on its own inside a 200.                          | `core.malformed_request`, `core.validation`, `core.payload_too_large`, `core.unsupported` (405)                                                  |
| `GET /_keelwerk/v1/subscribe` and `POST /_keelwerk/v1/subscribe` | Opens a server-sent event stream for a subscription.                                               | `core.not_found`, `core.unsupported`, `core.quota_exceeded`, `core.concurrency_limited`, `core.csrf`, `core.malformed_request`                   |
| `GET /_keelwerk/v1/surface`                                      | The app's surface at the caller's API version, with an `ETag`; 304 for a matching `If-None-Match`. | `core.unsupported` (405 for another method)                                                                                                      |
| `GET /_keelwerk/v1/capabilities`                                 | The deployment's capabilities, from the action `core.capabilities`.                                | `core.unsupported` (405 for another method)                                                                                                      |
| `GET /_keelwerk/v1/live` as a WebSocket upgrade                  | A `keelwerk.live.v1` socket.                                                                       | `core.not_found`, `core.quota_exceeded`, `core.concurrency_limited`, `core.malformed_request`, `core.csrf`; `core.unsupported` for a plain `GET` |
| `GET /_keelwerk/health`                                          | 200 with `{ "status": "ok" }`, without a session.                                                  | none                                                                                                                                             |
| `GET /_keelwerk/ready`                                           | 200 with `{ "status": "ready" }`, or 503 with `{ "status": "unavailable" }`.                       | `core.unavailable`                                                                                                                               |
| A path a mount covers                                            | The answer of the transport that registered the mount.                                             | `core.not_found` when no mount covers the path; `core.unsupported` (405) for a `HEAD` the route counts as a stream                               |

<!-- src: packages/transport-http/src/serve-request.ts:46-83, packages/transport-http/src/serve-request.ts:86-95, packages/transport-http/src/serve-request.ts:130-132, packages/transport-http/src/invoke-endpoint.ts:10-29, packages/transport-http/src/batch-endpoint.ts:11-50, packages/transport-http/src/subscribe-endpoint.ts:25-60, packages/transport-http/src/surface-endpoint.ts:16-32, packages/transport-http/src/capabilities-endpoint.ts:8-19, packages/transport-http/src/dispatch-upgrade.ts:29-90, packages/transport-http/src/create-dispatcher.ts:28-37 -->

<!-- table:end -->

### Other parts

<!-- table:parts package=transport-http (written by pnpm docs:tables) -->

| Part                           | Kind                    | Plugs into                          | What it does                                                                                                                                                                                                 |
| ------------------------------ | ----------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `httpHost`                     | infrastructure entry    | `contracts.httpHost`                | Builds the host from its options and checks them when the deployment is defined.                                                                                                                             |
| `host.route(spec, handler)`    | method of the host      | transports                          | Mounts a handler at a path prefix of an app; see [Add a mount](docs/flows/add-a-mount.md).                                                                                                                   |
| `host.upgrade(spec, handler)`  | method of the host      | transports                          | Registers a WebSocket subprotocol on a path of an app; see [Register an upgrade](docs/flows/register-an-upgrade.md).                                                                                         |
| `host.fetch(request, options)` | method of the host      | tests and in-process callers        | Handles a request without a port; `options.remoteAddress` names the client address, and a request header never does; see [Name the client address of fetch](docs/flows/name-the-client-address-of-fetch.md). |
| `host.listen()`                | method of the host      | the runtime                         | Opens the TCP listener and the operator socket; see [Start the host](docs/flows/start-the-host.md).                                                                                                          |
| `host.stop(deadlineMs)`        | method of the host      | the runtime                         | Drains requests in flight, then cuts what is left; see [Stop the host](docs/flows/stop-the-host.md).                                                                                                         |
| operator socket                | Unix socket             | the deployment's `operator` setting | Answers the same requests as the TCP listener; a connection to it is operator access.                                                                                                                        |
| subprotocols                   | WebSocket upgrade table | `host.upgrade`                      | The host serves `keelwerk.live.v1` itself; `graphql-transport-ws` and `keelwerk.trpc.v1` are served for transports that register a path.                                                                     |

<!-- src: packages/transport-http/src/http-host.ts:13-22, packages/transport-http/src/create-http-host.ts:177-242, packages/transport-http/src/host-fetch.ts:12-25, packages/transport-http/src/operator-socket.ts:12-21, packages/transport-http/src/upgrade-table.ts:9-22 -->

<!-- table:end -->

## Use it

Install it with `pnpm add @keelwerk/transport-http`.

```ts
import { httpHost } from '@keelwerk/transport-http';

// An entry of the `infrastructure` list of the deployment.
httpHost({
  listen: {
    port: Number(process.env.PORT ?? 3000),
    hostname: process.env.KEELWERK_HOST ?? '127.0.0.1',
  },
}),
```

- Without `listen` the host serves `host.fetch` and the operator socket only.
- The listener binds the loopback address unless `hostname` says otherwise, so exposing the host is a deliberate choice.
- The forwarding headers of a request name its client address only when the request comes from a range in `trustedProxies`.

<!-- src: examples/portal/.launchway/deployment.ts:7, examples/portal/.launchway/deployment.ts:22-27, packages/transport-http/src/http-host-options.ts:6-12, packages/transport-http/src/http-host-options.ts:15-16 -->

## Flows

<!-- table:flows package=transport-http (written by pnpm docs:tables) -->

| Flow                                                                                           | Starts when                                   | Endings                     |
| ---------------------------------------------------------------------------------------------- | --------------------------------------------- | --------------------------- |
| [Handle a request at the host](docs/flows/handle-a-request-at-the-host.md)                     | A client sends a request                      | 5: 1 ok, 2 refused, 2 other |
| [Answer a readiness probe](docs/flows/answer-a-readiness-probe.md)                             | A client asks GET /_keelwerk/ready            | 2: 1 ok, 1 refused          |
| [Check the origin of a request](docs/flows/check-the-origin-of-a-request.md)                   | A request reaches the origin check            | 5: 2 refused, 3 other       |
| [Read a request body within its limits](docs/flows/read-a-request-body-within-its-limits.md)   | A request with a body is read                 | 6: 2 ok, 4 refused          |
| [Add a mount](docs/flows/add-a-mount.md)                                                       | A transport calls host.route                  | 4: 1 ok, 3 refused          |
| [Hold a stream slot for a route](docs/flows/hold-a-stream-slot-for-a-route.md)                 | A route counted as a stream is served         | 8: 4 ok, 3 refused, 1 other |
| [End a stream the host serves](docs/flows/end-a-stream-the-host-serves.md)                     | The host holds a wrapped stream body          | 8: 2 ok, 1 refused, 5 other |
| [Accept a live socket](docs/flows/accept-a-live-socket.md)                                     | A client upgrades to keelwerk.live.v1         | 5: 1 ok, 4 refused          |
| [Serve a live socket](docs/flows/serve-a-live-socket.md)                                       | A live socket is accepted                     | 8: 1 ok, 2 refused, 5 other |
| [Start the host](docs/flows/start-the-host.md)                                                 | The runtime starts the host                   | 4: 2 ok, 2 other            |
| [Stop the host](docs/flows/stop-the-host.md)                                                   | The runtime stops the host                    | 2: 2 ok                     |
| [Register an upgrade](docs/flows/register-an-upgrade.md)                                       | A transport calls host.upgrade                | 6: 1 ok, 5 other            |
| [Accept a registered socket](docs/flows/accept-a-registered-socket.md)                         | A client upgrades to a registered subprotocol | 3: 1 ok, 2 other            |
| [Serve a registered socket](docs/flows/serve-a-registered-socket.md)                           | A registered socket is accepted               | 5: 1 refused, 4 other       |
| [Open a session on a registered socket](docs/flows/open-a-session-on-a-registered-socket.md)   | A handler calls open with credentials         | 4: 1 ok, 1 refused, 2 other |
| [Take a slot on a registered socket](docs/flows/take-a-slot-on-a-registered-socket.md)         | A handler asks for a slot                     | 6: 2 ok, 4 refused          |
| [Open a subscription stream](docs/flows/open-a-subscription-stream.md)                         | A client calls subscribe                      | 8: 1 ok, 7 refused          |
| [Serve a subscription stream](docs/flows/serve-a-subscription-stream.md)                       | A subscription stream opens                   | 7: 2 refused, 5 other       |
| [Run a server-sent event connection](docs/flows/run-a-server-sent-event-connection.md)         | The carrier uses the connection               | 6: 2 ok, 1 refused, 3 other |
| [Check the host options](docs/flows/check-the-host-options.md)                                 | A deployment calls httpHost                   | 6: 1 ok, 5 other            |
| [Name the client address of fetch](docs/flows/name-the-client-address-of-fetch.md)             | A caller calls host.fetch                     | 3: 2 ok, 1 other            |
| [Read the client address behind a proxy](docs/flows/read-the-client-address-behind-a-proxy.md) | A request arrives on a socket                 | 5: 5 ok                     |

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=transport-http (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- table:end -->

<!-- table:error-codes package=transport-http (written by pnpm docs:tables) -->

| Code                       | HTTP | When                                                                                | Flows                                                                                                                                                                                                                                        |
| -------------------------- | ---- | ----------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.concurrency_limited` | 429  | The deployment's limit on a tenant's live connections refuses a stream or a socket. | [Hold a stream slot for a route](docs/flows/hold-a-stream-slot-for-a-route.md), [Accept a live socket](docs/flows/accept-a-live-socket.md)                                                                                                   |
| `core.csrf`                | 403  | A cookie request that changes state or opens a stream has no allowed origin.        | [Check the origin of a request](docs/flows/check-the-origin-of-a-request.md)                                                                                                                                                                 |
| `core.internal`            | 500  | The router throws an unexpected failure; a mount prefix is refused.                 | [Handle a request at the host](docs/flows/handle-a-request-at-the-host.md), [Add a mount](docs/flows/add-a-mount.md)                                                                                                                         |
| `core.malformed_request`   | 400  | The WebSocket handshake is refused.                                                 | [Accept a live socket](docs/flows/accept-a-live-socket.md)                                                                                                                                                                                   |
| `core.not_found`           | 404  | The app has no websocket carrier, or the session's version has no surface.          | [Accept a live socket](docs/flows/accept-a-live-socket.md), [Serve a live socket](docs/flows/serve-a-live-socket.md)                                                                                                                         |
| `core.payload_too_large`   | 413  | A body is above `maxBodyBytes`, declared or streamed.                               | [Read a request body within its limits](docs/flows/read-a-request-body-within-its-limits.md)                                                                                                                                                 |
| `core.quota_exceeded`      | 429  | A bound of the host is full; too many invokes wait on a socket.                     | [Hold a stream slot for a route](docs/flows/hold-a-stream-slot-for-a-route.md), [Accept a live socket](docs/flows/accept-a-live-socket.md), [Serve a live socket](docs/flows/serve-a-live-socket.md)                                         |
| `core.unauthenticated`     | 401  | A chunk reaches the host after the session expired.                                 | [End a stream the host serves](docs/flows/end-a-stream-the-host-serves.md)                                                                                                                                                                   |
| `core.unavailable`         | 503  | The host stops; the body budget is full; the ready check fails.                     | [Handle a request at the host](docs/flows/handle-a-request-at-the-host.md), [Answer a readiness probe](docs/flows/answer-a-readiness-probe.md), [Read a request body within its limits](docs/flows/read-a-request-body-within-its-limits.md) |
| `core.unsupported`         | 405  | A `HEAD` request reaches a route that counts it as a stream.                        | [Hold a stream slot for a route](docs/flows/hold-a-stream-slot-for-a-route.md)                                                                                                                                                               |

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings package=transport-http (written by pnpm docs:tables) -->

| Setting                                | Type                        | Range                                     | Default                                             | What it sets                                                                           |
| -------------------------------------- | --------------------------- | ----------------------------------------- | --------------------------------------------------- | -------------------------------------------------------------------------------------- |
| `listen`                               | object `{ port, hostname }` | `port` is a number; `0` picks a free port | none                                                | The TCP listener; `hostname` defaults to `127.0.0.1`.                                  |
| `trustedProxies`                       | list of CIDR ranges         | none                                      | `[]`                                                | Ranges whose forwarding headers name the client address.                               |
| `maxBodyBytes`                         | integer                     | at least `1`                              | `1048576`                                           | The largest request body, in bytes.                                                    |
| `maxConnections`                       | integer                     | at least `1`                              | `11024`                                             | Connections each listener holds at once; the default is `live.maxStreams` plus `1024`. |
| `requestTimeoutMs`                     | integer                     | `1` to `2147483647`                       | `60000`                                             | Milliseconds a client has to send its whole request.                                   |
| `headersTimeoutMs`                     | integer                     | `1` to `requestTimeoutMs`                 | `10000`, or `requestTimeoutMs` when that is lower   | Milliseconds a client has to send its headers; at most `requestTimeoutMs`.             |
| `keepAliveTimeoutMs`                   | integer                     | `1` to `2147483647`                       | `5000`                                              | Milliseconds an idle connection stays open.                                            |
| `timeoutCheckMs`                       | integer                     | `1` to `2147483647`                       | `1000`                                              | How often the two request time limits are checked.                                     |
| `maxHeaderBytes`                       | integer                     | at least `1`                              | `16384`                                             | Bytes of the request line and headers.                                                 |
| `maxBodyBytesInFlight`                 | integer                     | at least `maxBodyBytes`                   | the larger of `67108864` and 4 times `maxBodyBytes` | Bytes of request bodies the TCP listener reads at once.                                |
| `live.heartbeatMs`                     | integer                     | none                                      | `15000`                                             | Milliseconds of silence before a stream sends a ping comment.                          |
| `live.maxDurationMs`                   | integer                     | none                                      | `86400000`                                          | The longest life of a stream or a socket.                                              |
| `live.maxBufferedBytes`                | integer                     | none                                      | `1048576`                                           | Bytes one connection queues for its client.                                            |
| `live.stallMs`                         | integer                     | none                                      | `30000`                                             | How long a write may wait on a client before the connection closes.                    |
| `live.maxStreamsPerPrincipal`          | integer                     | none                                      | `20`                                                | Open streams and sockets of one principal.                                             |
| `live.maxStreamsPerTenant`             | integer                     | none                                      | `1000`                                              | Open streams and sockets of one tenant.                                                |
| `live.maxAnonymousStreamsPerTenant`    | integer                     | none                                      | `200`                                               | Of a tenant's streams, those of anonymous callers together.                            |
| `live.maxStreams`                      | integer                     | none                                      | `10000`                                             | Open streams and sockets of the process.                                               |
| `liveSocket.heartbeatMs`               | integer                     | none                                      | `30000`                                             | Milliseconds between the pings of a live socket.                                       |
| `liveSocket.pongTimeoutMs`             | integer                     | none                                      | `10000`                                             | How long a socket may go without a pong after a ping.                                  |
| `liveSocket.helloTimeoutMs`            | integer                     | none                                      | `10000`                                             | The time a socket has to say hello.                                                    |
| `liveSocket.maxSubscriptionsPerSocket` | integer                     | none                                      | `100`                                               | Subscriptions of one socket.                                                           |
| `liveSocket.maxMessageBytes`           | integer                     | none                                      | `maxBodyBytes`                                      | The largest message a socket accepts.                                                  |
| `liveSocket.maxMessagesPerWindow`      | integer                     | none                                      | `200`                                               | Messages a socket may send in one window.                                              |
| `liveSocket.messageWindowMs`           | integer                     | none                                      | `10000`                                             | The length of that window.                                                             |
| `liveSocket.maxPendingInvokes`         | integer                     | none                                      | `32`                                                | Invokes waiting on one socket.                                                         |
| `liveSocket.revalidateMs`              | integer                     | none                                      | `60000`                                             | How often the host checks the session of a stream or a socket.                         |

<!-- src: packages/transport-http/src/http-host-options.ts:6-48, packages/transport-http/src/host-bounds.ts:12-57, packages/transport-http/src/create-http-host.ts:59-88 -->

<!-- table:end -->

An app sets them in the options of `httpHost`, in the `infrastructure` list of the deployment. The options are checked when the entry is built: a value outside its range throws a `TypeError`.

<!-- src: examples/portal/.launchway/deployment.ts:22-27, packages/transport-http/src/http-host.ts:13-22, packages/transport-http/src/host-bounds.ts:13-55 -->

### Fixed limits

| Limit                                 | Value                                                     | Applies to                 |
| ------------------------------------- | --------------------------------------------------------- | -------------------------- |
| Invocations in one batch              | `20`                                                      | `POST /_keelwerk/v1/batch` |
| Path of the operator socket           | `100` bytes; a longer path moves to a short fallback path | The operator socket        |
| Queued invoke text on one live socket | 4 times `liveSocket.maxMessageBytes`                      | Invokes of a live socket   |

<!-- src: packages/transport-http/src/batch-endpoint.ts:11, packages/transport-http/src/operator-socket-path.ts:6-19, packages/transport-http/src/serve-live-socket.ts:24-25 -->

## Related packages

<!-- table:related package=transport-http (written by pnpm docs:tables) -->

| Package                   | Relation | What it adds here                                                                |
| ------------------------- | -------- | -------------------------------------------------------------------------------- |
| [Core](../core/README.md) | needs    | The invoker, the contracts and the error codes the host serves and answers with. |

<!-- src: packages/transport-http/package.json:31 -->

<!-- table:end -->
