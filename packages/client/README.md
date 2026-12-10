# @keelwerk/client

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=client (written by pnpm docs:tables) -->

| Category              | On npm | Needs                     | Works with |
| --------------------- | ------ | ------------------------- | ---------- |
| ✚ Clients and tooling | yes    | [Core](../core/README.md) | none       |

<!-- table:end -->

A typed client for a keelwerk app: it calls actions, follows subscriptions and waits for effects over HTTP or a Unix socket, with values in their in-process form.

<!-- src: packages/client/src/index.ts:1-23, packages/client/src/create-remote-client.ts:102-106 -->

## Why use it

- A network failure is retried up to three times with the same command id.
- Temporal values and `bigint` arrive in their in-process form, as the app declares them.
- A declared error arrives as a `ClientError` with its details decoded.
- A command whose wait fails after it committed is not retryable and names its command id.
- A subscription resumes from its last token after a cut in the middle of the stream; an item that carried a token is not sent again.

<!-- src: packages/client/test/retry.test.ts:54, packages/client/test/remote-client.test.ts:45, packages/client/test/remote-client.test.ts:155, packages/client/test/live/remote-client-no-live.test.ts:88, packages/client/test/live/resume-frames.test.ts:110 -->

## What it adds

### Entry points

| Import                         | Main exports                                                                                   | What they give you                                                                    |
| ------------------------------ | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| `@keelwerk/client`             | `createRemoteClient`, `AppClient`, `RemoteClientOptions`                                       | A typed client for one app, and the options it takes.                                 |
| `@keelwerk/client`             | `ClientError`, `TaxonomyError`, `DeclaredError`, `DeclaredErrorOf`                             | The error a call rejects with, and the types of the declared errors.                  |
| `@keelwerk/client`             | `InputOf`, `ResultOf`, `EventOf`, `InvokableRef`, `SubscriptionRef`, `Prefer`, `InvokeOptions` | Types that follow the app's actions: inputs, results, events and call options.        |
| `@keelwerk/client`             | `createRetryPolicy`, `RetryPolicy`                                                             | The default retry policy and its overrides.                                           |
| `@keelwerk/client`             | `isReceipt`                                                                                    | Tells the receipt of an async command from a value.                                   |
| `@keelwerk/client`             | `settleEffects`, `resumeFrames`, `liveLegEventsOf`, `LiveLegRequest`, `LiveLegEvent`           | Waiting on effect statuses, and resuming a subscription over a connection you supply. |
| `@keelwerk/client`             | `version`                                                                                      | The client's version string, sent in the `keelwerk-client` header.                    |
| `@keelwerk/client/unix-socket` | `unixSocketFetch`                                                                              | A fetch that talks to a Unix socket, for a `unix://` URL.                             |

<!-- src: packages/client/src/index.ts:1-23, packages/client/src/unix-socket/index.ts:1, packages/client/src/request-headers.ts:4-10 -->

The client that `createRemoteClient` returns has six methods.

- `invoke` runs an action and returns its value, or rejects with a `ClientError`.
- `attempt` runs an action and returns `{ ok: true, value }` or `{ ok: false, error }`; it does not reject.
- `subscribe` returns an async iterable of the items of a subscription and resumes it after a dropped connection.
- `waitForEffects` waits until the effects of a command, named by id, have settled.
- `as` returns a client bound to another backend, tenant or token.
- `surface` returns the app's surface, the description of its actions, at the client's API version.

<!-- src: packages/client/src/app-client.ts:16-86 -->

### Commands

This package ships no command line command.

<!-- src: packages/client/package.json:10-24 -->

### Other parts

This package declares no entities, rules, reactions or events. It consumes the protocol of a keelwerk server.

<!-- src: packages/client/src/index.ts:1-23 -->

## Use it

Install it with `pnpm add @keelwerk/client`.

```ts
import { createRemoteClient } from '@keelwerk/client';
import { apiVersion } from './keelwerk.generated.ts';

const client = createRemoteClient<ShopApp>({
  url: 'https://shop.example',
  apiVersion,
});
```

Then `await client.invoke('shop.ping', undefined)` runs the action `shop.ping`, and `client.attempt('shop.cancelAll', {})` gives `{ ok: false, error }` when the app refuses it.

- `ShopApp` is the type of the app the client calls; `apiVersion` is the value the app's generated file exports, the version its types were compiled with.
- A `unix://` URL needs `unixSocketFetch` from `@keelwerk/client/unix-socket` as its `fetch`, and it cannot use `live: 'websocket'`.
- Waiting for effects (`waitEffects`) needs the live module in the app; without it the call is refused before anything is sent.

<!-- src: packages/client/test/real-host.test.ts:72-80, packages/client/src/remote-client-options.ts:8-9, packages/client/src/create-remote-client.ts:114-121, packages/client/test/live/remote-client-no-live.test.ts:77 -->

## Flows

Each flow starts with a caller's call on the client.

<!-- table:flows package=client (written by pnpm docs:tables) -->

| Flow                                                                                 | Starts when                                           | Endings                     |
| ------------------------------------------------------------------------------------ | ----------------------------------------------------- | --------------------------- |
| [Create a client](docs/flows/create-a-client.md)                                     | A caller calls `createRemoteClient`                   | 5: 1 ok, 4 other            |
| [Call an action](docs/flows/call-an-action.md)                                       | A caller calls `invoke` or `attempt`                  | 1: 1 ok                     |
| [Send a call and read its answer](docs/flows/send-a-call-and-read-its-answer.md)     | A caller calls an action                              | 7: 6 refused, 1 other       |
| [Wait for the effects of a command](docs/flows/wait-for-the-effects-of-a-command.md) | A call asks to wait for its command's effects         | 4: 1 ok, 2 refused, 1 other |
| [Load the surface](docs/flows/load-the-surface.md)                                   | A caller calls `surface`, or a call needs the surface | 4: 1 ok, 3 refused          |
| [Wait for effects by id](docs/flows/wait-for-effects-by-id.md)                       | A caller calls `waitForEffects`                       | 5: 2 ok, 1 refused, 2 other |
| [Subscribe to a stream](docs/flows/subscribe-to-a-stream.md)                         | A caller starts iterating `subscribe`                 | 7: 6 refused, 1 other       |
| [Subscribe over server-sent events](docs/flows/subscribe-over-server-sent-events.md) | A subscription opens a connection                     | 6: 5 refused, 1 other       |
| [Read server-sent events](docs/flows/read-server-sent-events.md)                     | An event stream is open                               | 5: 3 refused, 2 other       |
| [Subscribe over a WebSocket](docs/flows/subscribe-over-a-websocket.md)               | A subscription opens a socket                         | 4: 2 refused, 2 other       |

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

This package declares one error code of its own, `client.effects_unsettled`. An error the server sends reaches the caller with the code, kind and message the server gave; the codes below are those the client raises itself.

<!-- src: packages/client/src/client-error.ts:4-49, packages/client/src/client-failure.ts:4-23, packages/client/src/error-of-envelope.ts:10-47 -->

<!-- table:error-codes package=client (written by pnpm docs:tables) -->

| Code                       | HTTP | When                                                                             | Flows                                                                                                                                                                                                                                                                                    |
| -------------------------- | ---- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `client.effects_unsettled` | 503  | The wait ended before every effect settled, for example at the timeout.          | [Wait for the effects of a command](docs/flows/wait-for-the-effects-of-a-command.md)                                                                                                                                                                                                     |
| `core.api_version_retired` | 410  | The stream ends because its API version is retired.                              | [Subscribe to a stream](docs/flows/subscribe-to-a-stream.md)                                                                                                                                                                                                                             |
| `core.internal`            | 500  | The answer, the surface or an item does not fit what the client expects.         | [Send a call and read its answer](docs/flows/send-a-call-and-read-its-answer.md); [Load the surface](docs/flows/load-the-surface.md); [Subscribe to a stream](docs/flows/subscribe-to-a-stream.md)                                                                                       |
| `core.live_unavailable`    | 503  | The surface has no live module, or the subscribe endpoint is missing.            | [Send a call and read its answer](docs/flows/send-a-call-and-read-its-answer.md); [Subscribe to a stream](docs/flows/subscribe-to-a-stream.md)                                                                                                                                           |
| `core.not_found`           | 404  | The action or subscription is missing, or an effect id is unknown to the caller. | [Send a call and read its answer](docs/flows/send-a-call-and-read-its-answer.md); [Subscribe to a stream](docs/flows/subscribe-to-a-stream.md); [Wait for effects by id](docs/flows/wait-for-effects-by-id.md)                                                                           |
| `core.unavailable`         | 503  | No answer after the retries, or a failed wait after the command committed.       | [Send a call and read its answer](docs/flows/send-a-call-and-read-its-answer.md); [Load the surface](docs/flows/load-the-surface.md); [Subscribe to a stream](docs/flows/subscribe-to-a-stream.md); [Wait for the effects of a command](docs/flows/wait-for-the-effects-of-a-command.md) |
| `core.validation`          | 422  | The input does not fit the fields of the action.                                 | [Send a call and read its answer](docs/flows/send-a-call-and-read-its-answer.md); [Subscribe to a stream](docs/flows/subscribe-to-a-stream.md)                                                                                                                                           |

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings package=client (written by pnpm docs:tables) -->

| Setting             | Type                     | Range                              | Default                         | What it sets                                                               |
| ------------------- | ------------------------ | ---------------------------------- | ------------------------------- | -------------------------------------------------------------------------- |
| `url`               | string                   | `http://`, `https://` or `unix://` | none                            | The origin of the app, or the socket path of a `unix://` URL.              |
| `apiVersion`        | string                   | none                               | none                            | The API version the types were compiled with; sent with each request.      |
| `token`             | string                   | none                               | none                            | The credential sent as a bearer token with each request.                   |
| `backend`           | string                   | none                               | none                            | The backend the requests address; sent as `x-keelwerk-backend`.            |
| `tenant`            | string                   | none                               | none                            | The tenant the requests address; sent as `x-keelwerk-tenant`.              |
| `deviceId`          | string                   | none                               | none                            | A client-chosen device id; sent as `keelwerk-client-id`.                   |
| `fetch`             | `typeof fetch`           | none                               | `globalThis.fetch`              | The function that sends the requests.                                      |
| `surface`           | `ApiSurface`             | none                               | none                            | The committed surface; with it no request for the surface is sent.         |
| `live`              | `'sse'` or `'websocket'` | none                               | `'sse'`                         | The carrier of subscriptions.                                              |
| `webSocket`         | function                 | none                               | the platform `WebSocket`        | Opens the socket for `live: 'websocket'`.                                  |
| `retry.retries`     | integer                  | none                               | `3`                             | Retries of a network failure or a gateway answer, after the first attempt. |
| `retry.baseDelayMs` | integer                  | none                               | `200`                           | The base of the backoff, in milliseconds.                                  |
| `retry.maxDelayMs`  | integer                  | none                               | `5000`                          | The cap of the backoff, in milliseconds.                                   |
| `retry.random`      | function                 | none                               | `Math.random`                   | The random source of the backoff.                                          |
| `retry.sleep`       | function                 | none                               | a timer that honours the signal | How a retry waits.                                                         |

<!-- table:end -->

Pass these members in the options object of `createRemoteClient`, which reads them once, at creation.

<!-- src: packages/client/src/remote-client-options.ts:5-30, packages/client/src/create-remote-client.ts:107-146, packages/client/src/request-headers.ts:5-16, packages/client/src/create-retry-policy.ts:22-30 -->

### Fixed limits

| Limit                | Value | Applies to                                                  |
| -------------------- | ----- | ----------------------------------------------------------- |
| Effect ids per watch | `100` | `waitForEffects` and the waits of calls with `waitEffects`. |

<!-- src: packages/client/src/settle-effects.ts:4-5 -->

## Related packages

<!-- table:related package=client (written by pnpm docs:tables) -->

| Package                         | Relation | What it adds here                                                         |
| ------------------------------- | -------- | ------------------------------------------------------------------------- |
| [Core](../core/README.md)       | needs    | Supplies the protocol types and the wire helpers the client decodes with. |
| [CLI](../cli/README.md)         | used by  | Lists this package as a runtime dependency.                               |
| [Testing](../testing/README.md) | used by  | Lists this package as a runtime dependency.                               |

<!-- table:end -->
