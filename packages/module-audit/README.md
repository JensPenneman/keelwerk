# @keelwerk/module-audit

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=module-audit (written by pnpm docs:tables) -->

| Category  | On npm | Needs                     | Works with                                    |
| --------- | ------ | ------------------------- | --------------------------------------------- |
| ▲ Modules | no     | [Core](../core/README.md) | [Members module](../module-members/README.md) |

<!-- src: packages/module-audit/package.json:4, packages/module-audit/package.json:30-32, packages/module-audit/src/lib/is-tenant-admin.ts:14 -->

<!-- table:end -->

An audit trail: one entry for every event of a tenant, read by the operators who entered the tenant and by its admins and owners.

<!-- src: packages/module-audit/src/reactions/record-event.ts:13-54, packages/module-audit/src/policies/entry/operator.ts:5-10, packages/module-audit/src/policies/entry/tenant-admin.ts:6-12 -->

## Why use it

- Every event of a tenant leaves exactly one entry, even when its job is retried or delivered twice.
- No caller can create, change, archive or restore an entry, whatever a policy override allows.
- The remote address and the user agent are stored sealed, and only with a data subject.
- Erasing a person tombstones their entries; an event that arrives after the erasure leaves none.
- A role word alone reads nothing: only a members module membership with the role `admin` or `owner` does.

<!-- src: packages/module-audit/test/delivery.test.ts:15, packages/module-audit/test/delivery.test.ts:28, packages/module-audit/test/delivery.test.ts:58, packages/module-audit/test/integrity.test.ts:17, packages/module-audit/test/secrecy.test.ts:100, packages/module-audit/test/record-event.test.ts:58, packages/module-audit/test/erasure.test.ts:17, packages/module-audit/test/erasure.test.ts:59, packages/module-audit/test/readers.test.ts:68 -->

## What it adds

### Actions

<!-- table:actions module=audit (written by pnpm docs:tables) -->

| Action                     | Kind            | Principal | Runs | What it does                                                   |
| -------------------------- | --------------- | --------- | ---- | -------------------------------------------------------------- |
| `audit.entry.changes`      | generated query | `not set` | sync | Lists the entry ids created or changed since a query state.    |
| `audit.entry.get`          | generated query | `not set` | sync | Reads entries by id.                                           |
| `audit.entry.query`        | generated query | `not set` | sync | Lists the entries the caller may read, in pages.               |
| `audit.entry.queryChanges` | generated query | `not set` | sync | Lists entries entering or leaving a query since a query state. |

<!-- src: packages/module-audit/src/entities/entry.ts:56-59, packages/core/src/registry/generated-actions-of.ts:6-32, packages/core/src/generated-actions/generated-changes.ts:13-24, packages/module-audit/test/readers.test.ts:98-99 -->

<!-- table:end -->

### Data

<!-- table:entities module=audit (written by pnpm docs:tables) -->

| Entity        | Id prefix | History | Data subject | Table          | What it holds                                                                      |
| ------------- | --------- | ------- | ------------ | -------------- | ---------------------------------------------------------------------------------- |
| `audit.entry` | `aud`     | `state` | `subject`    | `audit__entry` | One event of a tenant: its type, stream, time, actor, action and request metadata. |

<!-- src: packages/module-audit/src/entities/entry.ts:33-60, packages/module-audit/migrations/own/0001-initial.ts:235-237 -->

<!-- table:end -->

`audit.entry` fields:

<!-- table:fields entity=audit.entry (written by pnpm docs:tables) -->

| Field           | Type    | Details                                                | What it holds                                             |
| --------------- | ------- | ------------------------------------------------------ | --------------------------------------------------------- |
| `eventId`       | string  | `unique`                                               | The id of the event the entry records.                    |
| `eventType`     | string  | none                                                   | The event's name, such as `notes.note.created`.           |
| `streamType`    | string  | none                                                   | The kind of stream the event belongs to.                  |
| `streamId`      | string  | none                                                   | The id of that stream.                                    |
| `streamVersion` | integer | none                                                   | The event's version in its stream.                        |
| `at`            | instant | none                                                   | When the event happened.                                  |
| `action`        | string  | optional                                               | The action that caused the event.                         |
| `commandId`     | string  | optional                                               | The command id of the call that caused it.                |
| `causationId`   | string  | optional                                               | The id of the event or call that caused it.               |
| `actorKind`     | enum    | `anonymous`, `user`, `service`, `operator` or `system` | Who acted.                                                |
| `actorVia`      | string  | none                                                   | How the actor reached the app.                            |
| `actorId`       | string  | optional                                               | A service id or an operator principal id; never a person. |
| `subject`       | subject | optional, `indexed`                                    | The data subject the event's request came from.           |
| `transport`     | string  | optional                                               | The transport of the request.                             |
| `remoteAddress` | string  | optional, up to `64` characters, `personal`            | The request's remote address, clipped.                    |
| `userAgent`     | string  | optional, up to `512` characters, `personal`           | The request's user agent, clipped.                        |

<!-- src: packages/module-audit/src/entities/entry.ts:36-55, packages/module-audit/src/reactions/record-event.ts:31-51 -->

<!-- table:end -->

### Events

<!-- table:events module=audit (written by pnpm docs:tables) -->

This package declares no events.

<!-- src: packages/module-audit/src/base.ts:4-9, packages/module-audit/src/module.generated.ts:9-13 -->

<!-- table:end -->

### Rules

<!-- table:rules module=audit (written by pnpm docs:tables) -->

| Rule                      | Effect | Applies to                   | Principal  | What it means                                                                                 |
| ------------------------- | ------ | ---------------------------- | ---------- | --------------------------------------------------------------------------------------------- |
| `audit.entry.noWrites`    | deny   | every write of `audit.entry` | any        | No caller creates, changes, archives or restores an entry; a policy override cannot allow it. |
| `audit.entry.operator`    | allow  | reads of `audit.entry`       | `operator` | An operator reads the audit trail of a tenant it entered.                                     |
| `audit.entry.tenantAdmin` | allow  | reads of `audit.entry`       | `user`     | A person with the members module role `admin` or `owner` in this tenant reads its trail.      |

<!-- src: packages/module-audit/src/policies/entry/no-writes.ts:5-11, packages/module-audit/src/policies/entry/operator.ts:5-10, packages/module-audit/src/policies/entry/tenant-admin.ts:6-12, packages/module-audit/src/lib/is-tenant-admin.ts:8-17 -->

<!-- table:end -->

### Other parts

<!-- table:parts module=audit (written by pnpm docs:tables) -->

| Part           | Kind                     | Plugs into                                                    | What it does                                                                  |
| -------------- | ------------------------ | ------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `recordEvent`  | reaction                 | every event of a tenant, except the five `audit.entry` events | Writes one `audit.entry` row for the event.                                   |
| `0001-initial` | migration, track `audit` | the module's own tables                                       | Creates `audit__entry` with sealed address and agent columns and two indexes. |

<!-- src: packages/module-audit/src/reactions/record-event.ts:13-54, packages/module-audit/migrations/own/0001-initial.ts:1-5, packages/module-audit/migrations/own/0001-initial.ts:199-241 -->

<!-- table:end -->

## Use it

This package is not published to npm; apps in this repository use it from the workspace.

```ts
import { defineApp } from '@keelwerk/core';
import { audit } from '@keelwerk/module-audit';

export const alone = defineApp({ id: 'alone', modules: [audit] as const });
```

- Without the Members module, only operators read entries; people with the role `admin` or `owner` read none.
- With the Members module in the app, its admins and owners read the entries of their tenant.
- Events of deployment scope, backend scope and process streams leave no entry.

<!-- src: packages/module-audit/src/module.test-d.ts:1-18, packages/module-audit/test/readers.test.ts:38, packages/module-audit/test/readers.test.ts:56, packages/module-audit/src/entities/entry.ts:28-31, packages/module-audit/src/reactions/record-event.ts:23 -->

## Flows

<!-- table:flows package=module-audit (written by pnpm docs:tables) -->

| Flow                                                                   | Starts when                                                   | Endings                     |
| ---------------------------------------------------------------------- | ------------------------------------------------------------- | --------------------------- |
| [Record an event](docs/flows/record-an-event.md)                       | An event is committed in a tenant                             | 6: 3 ok, 3 other            |
| [Read audit entries](docs/flows/read-audit-entries.md)                 | A caller calls audit.entry.query or audit.entry.get           | 4: 1 ok, 2 refused, 1 other |
| [Refuse a write to an entry](docs/flows/refuse-a-write-to-an-entry.md) | A caller calls audit.entry.create, update, archive or restore | 2: 1 refused, 1 other       |

<!-- src: packages/module-audit/src/reactions/record-event.ts:13-54, packages/module-audit/src/policies/entry/operator.ts:5-10, packages/module-audit/src/policies/entry/tenant-admin.ts:6-12 -->

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=audit (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with keelwerk's core codes below.

<!-- src: packages/module-audit/src/module.generated.ts:9-13 -->

<!-- table:end -->

<!-- table:error-codes package=module-audit (written by pnpm docs:tables) -->

| Code                   | HTTP | When                                                      | Flows                                                  |
| ---------------------- | ---- | --------------------------------------------------------- | ------------------------------------------------------ |
| `core.forbidden`       | 403  | The caller is not an operator or a tenant admin or owner. | [Read audit entries](docs/flows/read-audit-entries.md) |
| `core.unauthenticated` | 401  | The caller is anonymous.                                  | [Read audit entries](docs/flows/read-audit-entries.md) |

<!-- src: packages/module-audit/test/readers.test.ts:64, packages/module-audit/test/readers.test.ts:108-110 -->

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings module=audit (written by pnpm docs:tables) -->

This package has no settings.

<!-- src: packages/module-audit/src/base.ts:4-9 -->

<!-- table:end -->

### Fixed limits

| Limit                 | Value             | Applies to                  |
| --------------------- | ----------------- | --------------------------- |
| Stored remote address | `64` code points  | `audit.entry.remoteAddress` |
| Stored user agent     | `512` code points | `audit.entry.userAgent`     |

<!-- src: packages/module-audit/src/reactions/record-event.ts:46-51, packages/module-audit/src/entities/entry.ts:53-54 -->

## Related packages

<!-- table:related package=module-audit (written by pnpm docs:tables) -->

| Package                                             | Relation   | What it adds here                                                                    |
| --------------------------------------------------- | ---------- | ------------------------------------------------------------------------------------ |
| [Core](../core/README.md)                           | needs      | The module base, entity, rule and reaction definitions this module is built from.    |
| [Members module](../module-members/README.md)       | works with | Its memberships with the role `admin` or `owner` let a tenant's admins read entries. |
| [Accounts module](../module-accounts/README.md)     | works with | Sign-ups, logins and profile changes leave entries.                                  |
| [Auth module](../module-auth/README.md)             | works with | A login leaves one entry.                                                            |
| [Events](../events/README.md)                       | works with | Runs beside this module in the tests: reaction jobs, erasure and retention.          |
| [PostgreSQL adapter](../adapter-postgres/README.md) | works with | The migration applies on PostgreSQL with no plaintext address or agent in the table. |

<!-- src: packages/module-audit/package.json:30-41, packages/module-audit/src/lib/is-tenant-admin.ts:14, packages/module-audit/test/with-accounts.test.ts:23, packages/module-audit/test/integrity.test.ts:143, packages/module-audit/test/support/boot-audit.ts:2-5, packages/module-audit/test/migrations.postgres.test.ts:23 -->

<!-- table:end -->
