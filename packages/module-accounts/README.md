# @keelwerk/module-accounts

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=module-accounts (written by pnpm docs:tables) -->

| Category  | On npm | Needs                     | Works with |
| --------- | ------ | ------------------------- | ---------- |
| ▲ Modules | yes    | [Core](../core/README.md) | none       |

<!-- src: packages/module-accounts/package.json:26-28, packages/module-accounts/src/base.ts:7-14 -->

<!-- table:end -->

The directory of people: a profile per person with a unique e-mail address, registration, search, and a final deactivation. It needs no login module.

<!-- src: packages/module-accounts/src/entities/profile.ts:3-18, packages/module-accounts/src/actions/register.ts:6-14, packages/module-accounts/src/actions/profile/search.ts:5-8, packages/module-accounts/src/actions/profile/deactivate.ts:5-12 -->

## Why use it

- A taken e-mail address is refused whatever its case, also when two registrations arrive at once.
- Registration is closed until a backend opens it; an operator can always register a profile.
- A deactivated profile stays readable but cannot be updated, archived or deactivated again.
- No generated write can set the deactivation mark; only `accounts.profile.deactivate` does.
- A caller who cannot read addresses finds profiles by name only; each tenant sees only its own profiles.

<!-- src: packages/module-accounts/test/alone.test.ts:78, packages/module-accounts/test/alone.test.ts:91, packages/module-accounts/test/alone.test.ts:50, packages/module-accounts/test/alone.test.ts:178, packages/module-accounts/test/deactivation.test.ts:44, packages/module-accounts/test/deactivation.test.ts:57, packages/module-accounts/test/deactivation.test.ts:72, packages/module-accounts/test/alone.test.ts:154, packages/module-accounts/test/alone.test.ts:204 -->

## What it adds

### Actions

<!-- table:actions module=accounts (written by pnpm docs:tables) -->

| Action                          | Kind              | Principal | Runs | What it does                                                         |
| ------------------------------- | ----------------- | --------- | ---- | -------------------------------------------------------------------- |
| `accounts.identities`           | query             | `user`    | sync | Lists the sign-in methods that login modules offer for a profile.    |
| `accounts.profile.archive`      | generated command | `not set` | sync | Archives a profile.                                                  |
| `accounts.profile.changes`      | generated query   | `not set` | sync | Lists the ids of profile rows changed since a state token.           |
| `accounts.profile.create`       | generated command | `not set` | sync | Creates a profile row directly.                                      |
| `accounts.profile.deactivate`   | entity command    | `not set` | sync | Marks a profile deactivated, with an optional reason.                |
| `accounts.profile.get`          | generated query   | `not set` | sync | Reads profile rows by id under the caller's read plan.               |
| `accounts.profile.query`        | generated query   | `not set` | sync | Lists the profile rows the caller may read, in pages.                |
| `accounts.profile.queryChanges` | generated query   | `not set` | sync | Lists profile rows entering or leaving a query since a query state.  |
| `accounts.profile.restore`      | generated command | `not set` | sync | Restores an archived profile.                                        |
| `accounts.profile.search`       | entity query      | `not set` | sync | Finds profiles whose name or address starts with the text.           |
| `accounts.profile.set`          | generated command | `not set` | sync | Creates, updates, archives or restores several profiles in one call. |
| `accounts.profile.update`       | generated command | `not set` | sync | Changes fields of a profile.                                         |
| `accounts.register`             | command           | `not set` | sync | Creates a profile for a public caller when self-registration is on.  |

<!-- src: packages/module-accounts/src/module.generated.ts:20-21, packages/module-accounts/src/actions/identities.ts:5-26, packages/module-accounts/src/actions/register.ts:6-34, packages/module-accounts/src/actions/profile/deactivate.ts:5-12, packages/module-accounts/src/actions/profile/search.ts:5-22, packages/core/src/registry/generated-actions-of.ts:6-26, packages/core/src/registry/generated-action-entry.ts:66 -->

<!-- table:end -->

### Data

<!-- table:entities module=accounts (written by pnpm docs:tables) -->

| Entity             | Id prefix | History | Data subject | Table               | What it holds                                                           |
| ------------------ | --------- | ------- | ------------ | ------------------- | ----------------------------------------------------------------------- |
| `accounts.profile` | `prof`    | `chain` | `id`         | `accounts__profile` | One person: display name, e-mail address, locale and deactivation mark. |

<!-- src: packages/module-accounts/src/entities/profile.ts:3-5, packages/core/src/dsl/define-entity.ts:159-191, packages/module-accounts/migrations/own/0001-initial.ts:171-175 -->

<!-- table:end -->

`accounts.profile` fields:

<!-- table:fields entity=accounts.profile (written by pnpm docs:tables) -->

| Field           | Type    | Details                                         | What it holds                                                      |
| --------------- | ------- | ----------------------------------------------- | ------------------------------------------------------------------ |
| `displayName`   | string  | up to `120` characters, `indexed`               | The name shown for the person.                                     |
| `email`         | string  | e-mail format, `unique`, `personal`, `maskable` | The person's address, unique among profiles that are not archived. |
| `locale`        | string  | default `nl-BE`                                 | The person's language and region.                                  |
| `deactivatedAt` | instant | optional                                        | When the profile was deactivated.                                  |

<!-- src: packages/module-accounts/src/entities/profile.ts:6-15, packages/module-accounts/migrations/own/0001-initial.ts:153-163 -->

<!-- table:end -->

### Events

<!-- table:events module=accounts (written by pnpm docs:tables) -->

| Event                          | Data                                       | What it means                                                                                       |
| ------------------------------ | ------------------------------------------ | --------------------------------------------------------------------------------------------------- |
| `accounts.profile.deactivated` | `at` (instant), `reason` (optional string) | The profile is deactivated; `deactivatedAt` takes the value of `at`. The reason stays in the event. |

<!-- src: packages/module-accounts/src/entities/profile.ts:16-17 -->

<!-- table:end -->

### Rules

<!-- table:rules module=accounts (written by pnpm docs:tables) -->

| Rule                           | Effect | Applies to                                                                           | Principal  | What it means                                                             |
| ------------------------------ | ------ | ------------------------------------------------------------------------------------ | ---------- | ------------------------------------------------------------------------- |
| `accounts.identities.signedIn` | allow  | `accounts.identities`                                                                | `user`     | A signed-in person lists sign-in methods.                                 |
| `accounts.profile.frozen`      | deny   | `create`, `deactivate`, `update` and `archive` of a profile with `deactivatedAt` set | any        | A deactivated profile is read-only; the row is hidden from those actions. |
| `accounts.profile.mark`        | deny   | every write that sets `deactivatedAt`                                                | any        | Only a deactivation marks a profile.                                      |
| `accounts.profile.operator`    | allow  | every action on `accounts.profile`                                                   | `operator` | An operator may do everything on profiles.                                |
| `accounts.register.open`       | allow  | `accounts.register`                                                                  | any        | The action is public; the setting decides inside it.                      |
| `accounts.register.operator`   | allow  | `accounts.register`                                                                  | `operator` | An operator registers a profile whatever the setting says.                |

<!-- src: packages/module-accounts/src/module.generated.ts:23-25, packages/module-accounts/src/policies/identities/signed-in.ts:5-8, packages/module-accounts/src/policies/profile/frozen.ts:5-10, packages/module-accounts/src/policies/profile/mark.ts:6-11, packages/module-accounts/src/policies/profile/operator.ts:5-9, packages/module-accounts/src/policies/register/open.ts:5, packages/module-accounts/src/policies/register/operator.ts:6-9 -->

<!-- table:end -->

### Other parts

<!-- table:parts module=accounts (written by pnpm docs:tables) -->

| Part                   | Kind                        | Plugs into                                      | What it does                                                                                                    |
| ---------------------- | --------------------------- | ----------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `identityProviders`    | extension point             | filled by login modules                         | Takes `{ id, label, listFor(profileId) }`; `accounts.identities` reads every fill.                              |
| `findByEmail`          | service                     | other modules                                   | Returns the profile that holds an address, or nothing.                                                          |
| `registrationOpen`     | service                     | other modules                                   | Returns the `allowSelfRegistration` setting.                                                                    |
| `toCore`               | contribution                | the core module                                 | Carries the two fills below into core.                                                                          |
| `accounts.addresses`   | fill, `erasureReach`        | the core's `erasureReach` extension point       | Gives the address of an erased person's profile, and the addresses that a living profile of someone else holds. |
| `accounts.deactivated` | fill, `principalEnrichers`  | the core's `principalEnrichers` extension point | Refuses a person whose profile is deactivated.                                                                  |
| `0001-initial`         | migration, track `accounts` | the module's own tables                         | Creates `accounts__profile` with three indexes: name, unique address, address prefix.                           |

<!-- src: packages/module-accounts/src/extension-points/identity-providers.ts:12-19, packages/module-accounts/src/services/find-by-email.ts:4-6, packages/module-accounts/src/services/registration-open.ts:5-8, packages/module-accounts/src/module.generated.ts:27-34, packages/module-accounts/src/contributions/to-core/fills/erasure-reach.ts:10-31, packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:14-33, packages/module-accounts/migrations/own/0001-initial.ts:145-171 -->

<!-- table:end -->

## Use it

Install it with `pnpm add @keelwerk/module-accounts`.

```ts
import { defineApp } from '@keelwerk/core';
import { accounts } from '@keelwerk/module-accounts';

export const alone = defineApp({ id: 'alone', modules: [accounts] as const });
```

- Without a login module, `accounts.identities` answers an empty list; the Auth module fills `identityProviders` and signs people in.
- Self-registration is off by default; see [Register a profile](docs/flows/register-a-profile.md).
- No shipped rule lets a role read profiles; an app adds its own rule to give a directory, and an operator reads everything.

The rule an app adds for a directory:

```ts
  id: 'readers.profile.directory',
  module: 'readers',
  effect: 'allow',
  subject: { module: 'accounts', entity: 'profile' },
  actions: ['read', 'search'],
  principal: 'user',
  where: (ctx: { principal: { memberships: readonly { kind: string }[] } }) =>
    ctx.principal.memberships.some((membership) => membership.kind === 'readers.directory'),
  fields: [],
  reason: 'The application lets the readers of its directory browse people by name.',
  disabled: false,
  
```

<!-- src: packages/module-accounts/src/module.test-d.ts:41-43, packages/module-accounts/test/alone.test.ts:43, packages/module-auth/src/contributions/to-accounts/fills/identity-providers.ts:13-15, packages/module-accounts/src/config.ts:3, packages/module-accounts/test/alone.test.ts:144, packages/module-accounts/test/alone.test.ts:154 -->

## Flows

<!-- table:flows package=module-accounts (written by pnpm docs:tables) -->

| Flow                                                                     | Starts when                                            | Endings                     |
| ------------------------------------------------------------------------ | ------------------------------------------------------ | --------------------------- |
| [Register a profile](docs/flows/register-a-profile.md)                   | A caller invokes accounts.register                     | 5: 1 ok, 3 refused, 1 other |
| [List sign-in methods](docs/flows/list-sign-in-methods.md)               | A person calls accounts.identities                     | 6: 2 ok, 3 refused, 1 other |
| [Search profiles](docs/flows/search-profiles.md)                         | A caller invokes accounts.profile.search               | 5: 2 ok, 2 refused, 1 other |
| [Deactivate a profile](docs/flows/deactivate-a-profile.md)               | A caller invokes accounts.profile.deactivate           | 5: 1 ok, 3 refused, 1 other |
| [Change a profile](docs/flows/change-a-profile.md)                       | A caller invokes a generated write on accounts.profile | 5: 1 ok, 3 refused, 1 other |
| [Refuse a deactivated person](docs/flows/refuse-a-deactivated-person.md) | A request carries a person's credentials               | 3: 2 refused, 1 other       |

<!-- src: packages/module-accounts/src/actions/register.ts:15-33, packages/module-accounts/src/actions/identities.ts:11-25, packages/module-accounts/src/actions/profile/search.ts:9-22, packages/module-accounts/src/actions/profile/deactivate.ts:9-11, packages/module-accounts/src/policies/profile/frozen.ts:5-10, packages/module-accounts/src/policies/profile/mark.ts:6-11, packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:20-31 -->

<!-- table:end -->

The [map of every flow of this package](docs/flows/README.md) shows how they hand over to each other.

## Error codes

<!-- table:declared-errors module=accounts (written by pnpm docs:tables) -->

| Code                   | Kind       | HTTP | Message                                                                 |
| ---------------------- | ---------- | ---- | ----------------------------------------------------------------------- |
| `accounts.email_taken` | `conflict` | 409  | "This e-mail address is already in use." The error carries the `email`. |

<!-- src: packages/module-accounts/src/errors/email-taken.ts:3-7 -->

<!-- table:end -->

<!-- table:error-codes package=module-accounts (written by pnpm docs:tables) -->

| Code                   | HTTP | When                                                                                                 | Flows                                                                                                                                                                                                                                                                                |
| ---------------------- | ---- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `accounts.email_taken` | 409  | The address is already held by a profile.                                                            | [Register a profile](docs/flows/register-a-profile.md)                                                                                                                                                                                                                               |
| `core.conflict`        | 409  | A generated create or update uses an address another profile holds.                                  | [Change a profile](docs/flows/change-a-profile.md)                                                                                                                                                                                                                                   |
| `core.forbidden`       | 403  | Registration is closed to the caller; no rule allows the caller; a write sets the deactivation mark. | [Register a profile](docs/flows/register-a-profile.md), [List sign-in methods](docs/flows/list-sign-in-methods.md), [Search profiles](docs/flows/search-profiles.md), [Deactivate a profile](docs/flows/deactivate-a-profile.md), [Change a profile](docs/flows/change-a-profile.md) |
| `core.not_found`       | 404  | The profile is deactivated, archived or does not exist.                                              | [Deactivate a profile](docs/flows/deactivate-a-profile.md), [Change a profile](docs/flows/change-a-profile.md)                                                                                                                                                                       |
| `core.ticket_invalid`  | 401  | A stream ticket is redeemed for a person whose profile is deactivated.                               | [Refuse a deactivated person](docs/flows/refuse-a-deactivated-person.md)                                                                                                                                                                                                             |
| `core.unauthenticated` | 401  | An anonymous caller calls `accounts.identities`; a deactivated person presents credentials.          | [List sign-in methods](docs/flows/list-sign-in-methods.md), [Refuse a deactivated person](docs/flows/refuse-a-deactivated-person.md)                                                                                                                                                 |
| `core.validation`      | 422  | The input does not match the action's schema.                                                        | [Register a profile](docs/flows/register-a-profile.md), [List sign-in methods](docs/flows/list-sign-in-methods.md), [Search profiles](docs/flows/search-profiles.md), [Deactivate a profile](docs/flows/deactivate-a-profile.md)                                                     |

<!-- src: packages/module-accounts/src/actions/register.ts:16-21, packages/module-accounts/src/policies/profile/mark.ts:6-10, packages/module-accounts/src/policies/profile/frozen.ts:5-10, packages/core/src/write-path/load-target.ts:53-70, packages/core/src/invoker/stages/authorize.ts:41-44, packages/core/src/invoker/stages/validate.ts:31-36, packages/module-accounts/src/contributions/to-core/fills/principal-enrichers.ts:29, packages/core/src/invoker/open-session.ts:165-166, packages/module-accounts/test/alone.test.ts:112-119 -->

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings module=accounts (written by pnpm docs:tables) -->

| Setting                 | Type    | Range             | Default | What it sets                                                       |
| ----------------------- | ------- | ----------------- | ------- | ------------------------------------------------------------------ |
| `allowSelfRegistration` | boolean | `true` or `false` | `false` | Whether any caller may register a profile; an operator always may. |

<!-- src: packages/module-accounts/src/config.ts:3, packages/module-accounts/src/actions/register.ts:16 -->

<!-- table:end -->

A backend sets it at creation, under `accounts` in its settings, for example with the CLI flag `--settings`.

<!-- src: packages/cli/src/commands/backend/create.ts:17-20, packages/cli/src/commands/backend/create.ts:38-41, packages/core/src/control/create-backend.ts:75-103 -->

### Fixed limits

| Limit            | Value                       | Applies to                              |
| ---------------- | --------------------------- | --------------------------------------- |
| Display name     | up to `120` characters      | `accounts.register`, `accounts.profile` |
| Search text      | `3` to `80` characters      | `accounts.profile.search`               |
| Search page size | default `25`, at most `100` | `accounts.profile.search`               |

<!-- src: packages/module-accounts/src/actions/register.ts:8, packages/module-accounts/src/entities/profile.ts:7, packages/module-accounts/src/actions/profile/search.ts:6-8 -->

## Related packages

<!-- table:related package=module-accounts (written by pnpm docs:tables) -->

| Package                                                                      | Relation | What it adds here                                                                                                |
| ---------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------- |
| [Core](../core/README.md)                                                    | needs    | The module base, entity, commands, rules and extension points this module is built from.                         |
| [API keys module](../module-api-keys/README.md)                              | used by  | Lists this module as an optional partner; its keys of a deactivated person are revoked when both are in the app. |
| [Auth module](../module-auth/README.md)                                      | used by  | Fills `identityProviders` and reads `registrationOpen` when this module is in the app.                           |
| [Members module](../module-members/README.md)                                | used by  | Lists this module as an optional partner.                                                                        |
| [@keelwerk-examples/app-portal](../../examples/portal/apps/portal/README.md) | used by  | Provides the person profile of this example app, which signs people up over REST.                                |

<!-- src: packages/module-accounts/package.json:26-28, packages/module-api-keys/src/base.ts:11, packages/module-auth/package.json:29-32, packages/module-auth/src/base.ts:19, packages/module-auth/src/contributions/to-accounts/fills/identity-providers.ts:13-15, packages/module-auth/src/actions/sign-up.ts:31, packages/module-members/src/base.ts:12, examples/portal/apps/portal/src/modules.ts:1-5 -->

<!-- table:end -->
