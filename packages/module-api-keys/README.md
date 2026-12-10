# @keelwerk/module-api-keys

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=module-api-keys (written by pnpm docs:tables) -->

| Category  | On npm | Needs                     | Works with                                      |
| --------- | ------ | ------------------------- | ----------------------------------------------- |
| ▲ Modules | yes    | [Core](../core/README.md) | [Accounts module](../module-accounts/README.md) |

<!-- src: packages/module-api-keys/package.json:18-27, packages/module-api-keys/package.json:29-32, packages/module-api-keys/src/base.ts:11 -->

<!-- table:end -->

API keys for people: a signed-in person issues keys that act as them, with read or write scope, an expiry and an optional transport binding.

<!-- src: packages/module-api-keys/src/actions/create.ts:17-21, packages/module-api-keys/src/actions/create.ts:39-48, packages/module-api-keys/src/lib/key-scope.ts:1-2, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:55-63 -->

## Why use it

- The secret appears once: no row, event, receipt, job or log line holds it afterwards.
- Unknown, revoked, expired and other-tenant keys get one refusal at the same cost.
- A key never creates a key, so a leaked key cannot mint more keys.
- A key without the write scope acts as its owner for reads in every module and runs no command.
- Deactivating a person revokes all of their keys, however many they hold.

<!-- src: packages/module-api-keys/test/secrecy.test.ts:38, packages/module-api-keys/test/alone.test.ts:94, packages/module-api-keys/test/alone.test.ts:117, packages/module-api-keys/test/alone.test.ts:51, packages/module-api-keys/test/deactivation.test.ts:133, packages/module-api-keys/test/lookup-cost.test.ts:22 -->

## What it adds

### Actions

<!-- table:actions module=api-keys (written by pnpm docs:tables) -->

| Action                      | Kind             | Principal | Runs  | What it does                                                                         |
| --------------------------- | ---------------- | --------- | ----- | ------------------------------------------------------------------------------------ |
| `api-keys.create`           | command          | `user`    | sync  | Issues a `kwk_<publicId>_<secret>` key for the signed-in person and returns it once. |
| `api-keys.key.changes`      | generated query  | `not set` | sync  | Lists the ids of key rows changed since a state token.                               |
| `api-keys.key.get`          | generated query  | `not set` | sync  | Reads key rows by id under the caller's read plan.                                   |
| `api-keys.key.query`        | generated query  | `not set` | sync  | Lists the key rows the caller may read, in pages.                                    |
| `api-keys.key.queryChanges` | generated query  | `not set` | sync  | Lists key rows entering or leaving a query since a query state.                      |
| `api-keys.key.revoke`       | entity command   | `not set` | sync  | Sets `revokedAt` to now; the key stops resolving.                                    |
| `api-keys.recordUse`        | internal command | `service` | sync  | Sets `lastUsedAt` when the last use is due; skips revoked keys.                      |
| `api-keys.repinKey`         | internal command | `service` | sync  | Sets the stored `apiVersion` to the given date when it differs.                      |
| `api-keys.revokeSubject`    | internal command | `not set` | async | Sets `revokedAt` on every live key of the subject, paged by id.                      |

<!-- src: packages/module-api-keys/src/module.generated.ts:18-19, packages/module-api-keys/src/actions/create.ts:22-37, packages/module-api-keys/src/actions/record-use.ts:10-27, packages/module-api-keys/src/actions/repin-key.ts:9-22, packages/module-api-keys/src/actions/revoke-subject.ts:12-37, packages/module-api-keys/src/actions/key/revoke.ts:12-17, packages/core/src/registry/generated-actions-of.ts:20-26 -->

<!-- table:end -->

### Data

<!-- table:entities module=api-keys (written by pnpm docs:tables) -->

| Entity         | Id prefix | History | Data subject | Table           | What it holds                                                                    |
| -------------- | --------- | ------- | ------------ | --------------- | -------------------------------------------------------------------------------- |
| `api-keys.key` | `akey`    | `state` | `subject`    | `api_keys__key` | Owner, public id, verifier, label, scopes, expiry, pin, last use and revocation. |

<!-- src: packages/module-api-keys/src/entities/key.ts:3-7, packages/module-api-keys/migrations/own/0001-initial.ts:185-187 -->

<!-- table:end -->

`api-keys.key` fields:

<!-- table:fields entity=api-keys.key (written by pnpm docs:tables) -->

| Field        | Type            | Details                                     | What it holds                                                                                                                                       |
| ------------ | --------------- | ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `subject`    | subject         | `indexed`                                   | The owner of the key, its data subject.                                                                                                             |
| `subjectRef` | string          | optional                                    | The kind of record the owner's id names, such as `accounts.profile`.                                                                                |
| `publicId`   | string          | `unique`                                    | The public part of the token.                                                                                                                       |
| `verifier`   | verifier        | `hidden`                                    | A keyed hash of the secret; never returned.                                                                                                         |
| `label`      | string          | `1` to `120` characters, `personal`         | A name the owner gives the key.                                                                                                                     |
| `scopes`     | list of strings | pattern `read`, `write` or `transport:<id>` | What the key may do.                                                                                                                                |
| `expiresAt`  | instant         | optional                                    | When the key stops resolving.                                                                                                                       |
| `apiVersion` | string          | optional, `YYYY-MM-DD` shape                | The API version the key is served at, its pin. Once that version is retired, the key is served at the next served version and the stored pin moves. |
| `lastUsedAt` | instant         | optional                                    | The last recorded use; written at most once an hour.                                                                                                |
| `revokedAt`  | instant         | optional                                    | When the key was revoked.                                                                                                                           |

<!-- src: packages/module-api-keys/src/entities/key.ts:6-23, packages/module-api-keys/src/actions/create.ts:24-27, packages/module-api-keys/src/lib/last-use-due.ts:1-12 -->

<!-- table:end -->

### Events

<!-- table:events module=api-keys (written by pnpm docs:tables) -->

This package declares no events.

<!-- src: packages/module-api-keys/src/module.generated.ts:17-24 -->

<!-- table:end -->

### Rules

<!-- table:rules module=api-keys (written by pnpm docs:tables) -->

| Rule                          | Effect | Applies to                      | Principal  | What it means                                                             |
| ----------------------------- | ------ | ------------------------------- | ---------- | ------------------------------------------------------------------------- |
| `api-keys.create.signedIn`    | allow  | `api-keys.create`               | `user`     | A signed-in person creates keys, and a key creates none.                  |
| `api-keys.key.alreadyRevoked` | deny   | `api-keys.key.revoke`           | any        | A revoked key is hidden from the revoke command, so it answers not found. |
| `api-keys.key.operator`       | allow  | `api-keys.key.revoke`           | `operator` | An operator revokes the API key of a person.                              |
| `api-keys.key.own`            | allow  | the entity's reads and `revoke` | `user`     | A person reads and revokes their own keys.                                |
| `api-keys.readOnlyKey`        | deny   | every command                   | any        | A key without the `write` scope runs no command, in any module.           |

<!-- src: packages/module-api-keys/src/module.generated.ts:20, packages/module-api-keys/src/policies/create/signed-in.ts:6-10, packages/module-api-keys/src/policies/key/already-revoked.ts:9-13, packages/module-api-keys/src/policies/key/operator.ts:10-15, packages/module-api-keys/src/policies/key/own.ts:5-10, packages/module-api-keys/src/policies/read-only-key.ts:5-10 -->

<!-- table:end -->

### Other parts

<!-- table:parts module=api-keys (written by pnpm docs:tables) -->

| Part                   | Kind                        | Plugs into                                                               | What it does                                                                                       |
| ---------------------- | --------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `api-keys.key`         | principal resolver          | the core's `principalResolvers` extension point, filled through `toCore` | Turns a presented key into its person, or refuses it. It also sets the last-use and re-pin timers. |
| `revokeOnDeactivation` | reaction, inline            | `accounts.profile.deactivated`, when the Accounts module is in the app   | Starts `api-keys.revokeSubject` for the deactivated person.                                        |
| `whenAccounts`         | condition                   | the optional Accounts module (`accounts`)                                | Adds `revokeOnDeactivation` when the Accounts module is in the app.                                |
| `toCore`               | contribution                | the core module                                                          | Carries the `api-keys.key` principal resolver into core.                                           |
| `0001-initial`         | migration, track `api-keys` | the module's own tables                                                  | Creates `api_keys__key` with its columns and two indexes.                                          |

<!-- src: packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:39-116, packages/module-api-keys/src/conditional/when-accounts/condition.ts:5, packages/module-api-keys/src/conditional/when-accounts/reactions/revoke-on-deactivation.ts:10-21, packages/module-api-keys/src/contributions/to-core/contribution.ts:3, packages/module-api-keys/migrations/own/0001-initial.ts:1-8 -->

<!-- table:end -->

## Use it

Install it with `pnpm add @keelwerk/module-api-keys @keelwerk/module-accounts @keelwerk/module-auth`.

```ts
import { defineApp } from '@keelwerk/core';
import { accounts } from '@keelwerk/module-accounts';
import { apiKeys } from '@keelwerk/module-api-keys';
import { auth } from '@keelwerk/module-auth';

export const keys = defineApp({ id: 'keys', modules: [accounts, auth, apiKeys] as const });
```

- The Auth module signs a person in; only a signed-in person creates keys, with `api-keys.create`.
- A request presents a key as `Authorization: Bearer kwk_<publicId>_<secret>`; see [Present a key](docs/flows/present-a-key.md).
- With the Accounts module in the app, deactivating a person revokes all their keys; see [Revoke keys on deactivation](docs/flows/revoke-keys-on-deactivation.md).
- A key with a `transport:<id>` scope works only on that transport.

<!-- src: packages/module-api-keys/src/module.test-d.ts:1-6, packages/module-accounts/src/module.generated.ts:40, packages/module-auth/src/module.generated.ts:191, packages/module-api-keys/src/actions/create.ts:22, packages/module-api-keys/src/policies/create/signed-in.ts:6-10, packages/module-api-keys/src/lib/presented-key.ts:3-8, packages/module-api-keys/src/conditional/when-accounts/condition.ts:5, packages/module-api-keys/test/alone.test.ts:173-181, packages/module-api-keys/test/with-auth.test.ts:14 -->

## Flows

<!-- table:flows package=module-api-keys (written by pnpm docs:tables) -->

| Flow                                                                     | Starts when                                           | Endings                     |
| ------------------------------------------------------------------------ | ----------------------------------------------------- | --------------------------- |
| [Create a key](docs/flows/create-a-key.md)                               | A person calls api-keys.create                        | 8: 1 ok, 6 refused, 1 other |
| [Present a key](docs/flows/present-a-key.md)                             | A request carries an API key                          | 6: 3 refused, 3 other       |
| [Re-check a stored key](docs/flows/re-check-a-stored-key.md)             | A job, ticket or stream check                         | 7: 1 ok, 4 refused, 2 other |
| [Revoke a key](docs/flows/revoke-a-key.md)                               | A caller invokes api-keys.key.revoke                  | 5: 1 ok, 3 refused, 1 other |
| [Revoke keys on deactivation](docs/flows/revoke-keys-on-deactivation.md) | A profile is deactivated                              | 4: 1 ok, 3 other            |
| [Record last use and re-pin](docs/flows/record-last-use-and-re-pin.md)   | A timer job or an outside caller                      | 6: 2 ok, 1 refused, 3 other |
| [Use a read-only key](docs/flows/use-a-read-only-key.md)                 | A read-only key makes a call                          | 5: 3 ok, 1 refused, 1 other |
| [List and read keys](docs/flows/list-and-read-keys.md)                   | A person calls api-keys.key.query or api-keys.key.get | 6: 4 ok, 1 refused, 1 other |

<!-- src: packages/module-api-keys/src/actions/create.ts:22-81, packages/module-api-keys/src/actions/key/revoke.ts:12-17, packages/module-api-keys/src/lib/key-refused.ts:3-5, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:66-86, packages/module-api-keys/src/contributions/to-core/fills/principal-resolvers.ts:94-114, packages/core/src/worker/resolve-principal-ref.ts:29-31, packages/core/src/worker/resolve-principal-ref.ts:157-158, packages/module-api-keys/src/actions/record-use.ts:15-26, packages/module-api-keys/src/actions/repin-key.ts:17-21, packages/module-api-keys/src/actions/revoke-subject.ts:16-35, packages/module-api-keys/src/policies/read-only-key.ts:6-10, packages/core/src/invoker/stages/authorize.ts:44, packages/core/src/generated-actions/generated-get.ts:79-83, packages/module-api-keys/src/policies/key/operator.ts:5-15 -->

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=api-keys (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- src: packages/module-api-keys/src/actions/create.ts:22-37 -->

<!-- table:end -->

<!-- table:error-codes package=module-api-keys (written by pnpm docs:tables) -->

| Code                    | HTTP | When                                                                                              | Flows                                                                                                                                                                                                    |
| ----------------------- | ---- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.conflict`         | 409  | The person holds 100 unrevoked keys.                                                              | [Create a key](docs/flows/create-a-key.md)                                                                                                                                                               |
| `core.forbidden`        | 403  | A key creates no key, a read-only key runs no command, or an operator or a service reads no keys. | [Create a key](docs/flows/create-a-key.md), [Revoke a key](docs/flows/revoke-a-key.md), [Use a read-only key](docs/flows/use-a-read-only-key.md), [List and read keys](docs/flows/list-and-read-keys.md) |
| `core.not_found`        | 404  | The key is revoked, belongs to another person, or does not exist.                                 | [Revoke a key](docs/flows/revoke-a-key.md)                                                                                                                                                               |
| `core.not_implemented`  | 501  | An internal command is called from outside.                                                       | [Record last use and re-pin](docs/flows/record-last-use-and-re-pin.md)                                                                                                                                   |
| `core.ticket_invalid`   | 401  | A stream ticket is redeemed for a key that is revoked, expired or not valid on that transport.    | [Re-check a stored key](docs/flows/re-check-a-stored-key.md)                                                                                                                                             |
| `core.unauthenticated`  | 401  | A presented key is refused, or a stored key does not resolve for an open stream or a queued job.  | [Present a key](docs/flows/present-a-key.md), [Re-check a stored key](docs/flows/re-check-a-stored-key.md)                                                                                               |
| `core.validation`       | 422  | The scopes lack `read` and `write`, or the expiry is out of range.                                | [Create a key](docs/flows/create-a-key.md)                                                                                                                                                               |
| `core.version_mismatch` | 412  | `ifVersion` is not the row's version.                                                             | [Revoke a key](docs/flows/revoke-a-key.md)                                                                                                                                                               |

<!-- src: packages/module-api-keys/src/actions/create.ts:39-55, packages/module-api-keys/src/actions/key/revoke.ts:12-17, packages/module-api-keys/src/lib/key-refused.ts:3-5, packages/core/src/write-path/load-target.ts:53-70, packages/core/src/invoker/stages/unknown-action.ts:4-10, packages/core/src/invoker/stages/locate-visible.ts:13-22, packages/module-api-keys/src/actions/revoke-subject.ts:12-15, packages/module-api-keys/src/policies/key/own.ts:5-11, packages/module-api-keys/src/policies/key/operator.ts:10-15, packages/core/src/worker/resolve-principal-ref.ts:29-31, packages/core/src/invoker/stages/resolve-principal.ts:52-61, packages/core/src/invoker/stages/resolve-principal.ts:128-143 -->

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings module=api-keys (written by pnpm docs:tables) -->

| Setting           | Type    | Range         | Default | What it sets                                                                                              |
| ----------------- | ------- | ------------- | ------- | --------------------------------------------------------------------------------------------------------- |
| `maxLifetimeDays` | integer | `1` to `3660` | `366`   | The longest a key lives, in days from its creation; also the lifetime of a key created without an expiry. |

<!-- src: packages/module-api-keys/src/config.ts:4-9 -->

<!-- table:end -->

A backend sets it at creation, under `api-keys` in its settings, for example with the CLI flag `--settings`.

<!-- src: packages/cli/src/commands/backend/create.ts:17-19, packages/cli/src/commands/backend/create.ts:38-41, packages/core/src/control/create-backend.ts:75-103 -->

### Fixed limits

| Limit                                 | Value                                                                                 | Applies to               |
| ------------------------------------- | ------------------------------------------------------------------------------------- | ------------------------ |
| Unrevoked keys per person             | `100`, expired keys included                                                          | `api-keys.create`        |
| Label                                 | `1` to `120` characters                                                               | `api-keys.create`        |
| Transport id in a scope               | `1` to `63` characters: lower-case letters, digits or hyphens, starting with a letter | `api-keys.create`        |
| Keys revoked per page on deactivation | `1000`                                                                                | `api-keys.revokeSubject` |
| Last-use recording interval           | `1` hour                                                                              | `api-keys.recordUse`     |

<!-- src: packages/module-api-keys/src/actions/create.ts:7-8, packages/module-api-keys/src/actions/create.ts:15, packages/module-api-keys/src/actions/create.ts:24, packages/module-api-keys/src/actions/revoke-subject.ts:4, packages/module-api-keys/src/lib/last-use-due.ts:1 -->

## Related packages

<!-- table:related package=module-api-keys (written by pnpm docs:tables) -->

| Package                                         | Relation   | What it adds here                                                                                     |
| ----------------------------------------------- | ---------- | ----------------------------------------------------------------------------------------------------- |
| [Core](../core/README.md)                       | needs      | The module base, fields, commands, rules, conditions and module definition this module is built from. |
| [Accounts module](../module-accounts/README.md) | works with | Its deactivation event revokes the person's keys, when the module is in the app.                      |
| [Auth module](../module-auth/README.md)         | works with | Signs a person in, so the person can create keys with `api-keys.create`.                              |
| [Events](../events/README.md)                   | works with | Its erasure worker ends the keys of an erased person and the work queued under them.                  |
| HTTP transport                                  | works with | Carries a key as an `Authorization: Bearer` header on requests, server-sent streams and sockets.      |
| [Live](../live/README.md)                       | works with | Issues the stream tickets a key redeems; the open streams of a revoked key end at their next check.   |
| REST transport                                  | works with | Carries a key as a bearer token on REST calls.                                                        |

<!-- src: packages/module-api-keys/package.json:29-39, packages/module-api-keys/test/erasure.test.ts:14, packages/module-api-keys/test/with-auth.test.ts:3-14, packages/module-api-keys/test/streams.test.ts:2-11, packages/module-api-keys/test/support/boot-owner-app.ts:3-41, packages/module-api-keys/src/conditional/when-accounts/condition.ts:2 -->

<!-- table:end -->
