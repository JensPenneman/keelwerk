# @keelwerk/live

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=live (written by pnpm docs:tables) -->

| Category           | On npm | Needs                     | Works with |
| ------------------ | ------ | ------------------------- | ---------- |
| ● Runtime services | yes    | [Core](../core/README.md) | none       |

<!-- src: packages/live/package.json:7-17, packages/live/package.json:29-31, packages/live/src/live-base.ts:6-13 -->

<!-- table:end -->

Live updates: a stream carries changes of entity rows to a subscriber, and a signed-in person issues a 60-second ticket that opens a stream from a URL.

<!-- src: packages/live/src/pokes/pokes-action.ts:33-41, packages/live/src/tickets/issue-ticket.ts:12-18, packages/live/src/tickets/ticket-lifetime-seconds.ts:2, packages/live/src/define-live.ts:25-43 -->

## Why use it

- Two requests that present one ticket at once open one session; the other gets `core.ticket_invalid`.
- A ticket opens a stream while it is under 60 seconds old, and is refused at exactly 60 seconds.
- Every invalid ticket gets the same answer, `core.ticket_invalid`, so a caller learns nothing of why.
- The database holds no ticket and no secret of one, whether it is unspent or spent.

<!-- src: packages/live/test/tickets/ticket-resolver.test.ts:46, packages/live/test/tickets/issue-ticket.test.ts:208, packages/live/test/tickets/ticket-resolver.test.ts:67, packages/live/test/tickets/issue-ticket.test.ts:121 -->

## What it adds

### Actions

<!-- table:actions module=live (written by pnpm docs:tables) -->

| Action        | Kind         | Principal | Runs    | What it does                                                                  |
| ------------- | ------------ | --------- | ------- | ----------------------------------------------------------------------------- |
| `live.pokes`  | subscription | `user`    | not set | Streams new state tokens of the entities the caller reads, per changed batch. |
| `live.ticket` | command      | `user`    | sync    | Issues a stream ticket for the caller, valid for 60 seconds.                  |

<!-- src: packages/live/src/pokes/pokes-action.ts:33-41, packages/live/src/tickets/issue-ticket.ts:12-18, packages/live/src/define-live.ts:20-23 -->

<!-- table:end -->

### Data

The package stores one entity, `live.streamTicket`, for the tickets it issues. Its fields:

<!-- table:fields entity=live.streamTicket (written by pnpm docs:tables) -->

| Field               | Type     | Details     | What it holds                                                   |
| ------------------- | -------- | ----------- | --------------------------------------------------------------- |
| `publicId`          | string   | `unique`    | The public part of a ticket; it finds the row.                  |
| `verifier`          | verifier | none        | The keyed HMAC-SHA-256 of the secret; the secret is not stored. |
| `principal`         | json     | `hidden`    | The reference of the principal the ticket stands for.           |
| `principalResolver` | string   | none        | The resolver of that reference.                                 |
| `principalId`       | string   | none        | The id of that principal.                                       |
| `action`            | string   | optional    | The subscription the ticket is bound to.                        |
| `endpoint`          | enum     | `subscribe` | The endpoint the ticket opens.                                  |
| `expiresAt`         | instant  | `indexed`   | The instant the ticket stops being valid.                       |
| `usedAt`            | instant  | optional    | When the ticket was spent.                                      |

<!-- src: packages/live/src/tickets/stream-ticket.ts:4-21 -->

<!-- table:end -->

### Events

<!-- table:events module=live (written by pnpm docs:tables) -->

This package declares no events.

<!-- src: packages/live/src/live-base.ts:6-13, packages/live/src/define-live.ts:19-44 -->

<!-- table:end -->

### Rules

<!-- table:rules module=live (written by pnpm docs:tables) -->

| Rule                   | Effect | Applies to    | Principal | What it means                                                   |
| ---------------------- | ------ | ------------- | --------- | --------------------------------------------------------------- |
| `live.pokes.signedIn`  | allow  | `live.pokes`  | `user`    | Any signed-in person may follow the pokes of their scope.       |
| `live.ticket.signedIn` | allow  | `live.ticket` | `user`    | Any signed-in person may ask for a ticket for their own stream. |

<!-- src: packages/live/src/pokes/pokes-signed-in.ts:6-8, packages/live/src/tickets/ticket-signed-in.ts:6-8 -->

<!-- table:end -->

### Other parts

<!-- table:parts module=live (written by pnpm docs:tables) -->

| Part           | Kind               | Plugs into                                      | What it does                                                                                      |
| -------------- | ------------------ | ----------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `live`         | contract           | modules that require the `live` contract        | Provides the `live` contract.                                                                     |
| `live.ticket`  | principal resolver | the core's `principalResolvers` extension point | Accepts a stream ticket as a credential; its redemption opens the stream as the stored principal. |
| `liveHub`      | fill               | the core's `liveHub` extension point            | Opens the live hub of each runtime, which feeds subscribers; its source serves `live.pokes`.      |
| `liveCarriers` | fill               | the core's `liveCarriers` extension point       | Carries a stream as server-sent events, or over a WebSocket.                                      |
| `toCore`       | contribution       | the core module                                 | Adds no members to the core.                                                                      |
| `migrations`   | migration          | the module's tables                             | Read from the package's `migrations` folder.                                                      |

<!-- src: packages/live/src/live-base.ts:9, packages/live/src/live-to-core.ts:4, packages/live/src/define-live.ts:24-43, packages/live/src/tickets/ticket-resolver-fill.ts:13, packages/live/src/tickets/ticket-resolver-fill.ts:24 -->

<!-- table:end -->

## Use it

Install it with `pnpm add @keelwerk/live`.

```ts
import { defineApp } from '@keelwerk/core';
import { live } from '@keelwerk/live';

export const streaming = defineApp({ id: 'streaming', modules: [live] });
```

- The module adds a `watch` action to every entity; it streams that entity's changes.
- Only a signed-in person follows the pokes and asks for tickets: the rules `live.pokes.signedIn` and `live.ticket.signedIn` allow the `user` kind.
- A ticket opens only the endpoint, and the action when it names one, that it was issued for.

<!-- src: packages/live/src/index.ts:11, packages/live/src/live-base.ts:11, packages/live/test/watch/watch-local-client.test.ts:12, packages/live/src/pokes/pokes-signed-in.ts:6-8, packages/live/src/tickets/ticket-signed-in.ts:6-8, packages/live/src/tickets/ticket-resolver-fill.ts:42-46 -->

## Flows

<!-- table:flows package=live (written by pnpm docs:tables) -->

| Flow                                                                                                 | Starts when                                    | Endings                     |
| ---------------------------------------------------------------------------------------------------- | ---------------------------------------------- | --------------------------- |
| [Issue a ticket](docs/flows/issue-a-ticket.md)                                                       | A signed-in person calls `live.ticket`         | 5: 1 ok, 3 refused, 1 other |
| [Redeem a ticket](docs/flows/redeem-a-ticket.md)                                                     | A carrier presents a stream ticket             | 6: 4 refused, 2 other       |
| [Subscribe to an entity](docs/flows/subscribe-to-an-entity.md)                                       | A subscriber reads `hub.entity`                | 8: 2 refused, 6 other       |
| [Deliver changes to an entity subscription](docs/flows/deliver-changes-to-an-entity-subscription.md) | A reader hands a batch to a live entity stream | 7: 7 other                  |
| [Subscribe to pokes](docs/flows/subscribe-to-pokes.md)                                               | A subscriber reads `hub.pokes`                 | 7: 2 refused, 5 other       |
| [Deliver pokes](docs/flows/deliver-pokes.md)                                                         | A reader hands a batch to a live pokes stream  | 7: 7 other                  |
| [Serve a stream over server-sent events](docs/flows/serve-over-sse.md)                               | A host serves a live stream over SSE           | 8: 1 refused, 7 other       |
| [Serve a stream over a WebSocket](docs/flows/serve-over-websocket.md)                                | A host serves a live stream over a socket      | 8: 1 refused, 7 other       |
| [Close the live hub](docs/flows/close-the-live-hub.md)                                               | The runtime closes the live hub                | 3: 3 other                  |

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=live (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- src: packages/live/src/tickets/issue-ticket.ts:20-27, packages/live/src/tickets/ticket-invalid.ts:5-6 -->

<!-- table:end -->

<!-- table:error-codes package=live (written by pnpm docs:tables) -->

| Code                    | HTTP | When                                                                             | Flows                                                                                                                                         |
| ----------------------- | ---- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.forbidden`        | 403  | The rule refuses the caller, or the principal has no reference to resolve again. | [Issue a ticket](docs/flows/issue-a-ticket.md)                                                                                                |
| `core.ticket_invalid`   | 401  | A ticket is refused for any reason, or it is presented at the deployment level.  | [Redeem a ticket](docs/flows/redeem-a-ticket.md)                                                                                              |
| `core.unsupported`      | 422  | A ticket is asked for at the deployment level.                                   | [Issue a ticket](docs/flows/issue-a-ticket.md)                                                                                                |
| `core.internal`         | 500  | A carrier is given a connection of another kind.                                 | [Serve a stream over server-sent events](docs/flows/serve-over-sse.md), [Serve a stream over a WebSocket](docs/flows/serve-over-websocket.md) |
| `core.live_unavailable` | 503  | The hub has no pokes source.                                                     | [Subscribe to pokes](docs/flows/subscribe-to-pokes.md)                                                                                        |
| `core.unavailable`      | 503  | The hub is closed, or a reader is at a subscriber limit.                         | [Subscribe to an entity](docs/flows/subscribe-to-an-entity.md), [Subscribe to pokes](docs/flows/subscribe-to-pokes.md)                        |

<!-- table:end -->

The endings every call shares are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings module=live (written by pnpm docs:tables) -->

This package has no settings.

<!-- src: packages/live/src/live-base.ts:6-13 -->

<!-- table:end -->

### Fixed limits

| Limit                                  | Value                                              | Applies to    |
| -------------------------------------- | -------------------------------------------------- | ------------- |
| Validity of a stream ticket            | `60` seconds                                       | `live.ticket` |
| Length of the `action` input           | `200` characters                                   | `live.ticket` |
| Principal reference stored in a ticket | `2048` characters of JSON, nested at most `6` deep | `live.ticket` |

<!-- src: packages/live/src/tickets/ticket-lifetime-seconds.ts:2, packages/live/src/tickets/issue-ticket.ts:13, packages/live/src/tickets/principal-ref-schema.ts:4, packages/live/src/tickets/principal-ref-schema.ts:6 -->

## Related packages

<!-- table:related package=live (written by pnpm docs:tables) -->

| Package                   | Relation | What it adds here                                                                                            |
| ------------------------- | -------- | ------------------------------------------------------------------------------------------------------------ |
| [Core](../core/README.md) | needs    | The module base, command, rule and fill helpers this package builds from, and the extension points it fills. |

<!-- src: packages/live/package.json:29-31 -->

<!-- table:end -->
