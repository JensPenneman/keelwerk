# @keelwerk-examples/app-portal

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=examples/portal/apps/portal (written by pnpm docs:tables) -->

| Category | On npm | Needs                                                                                                                                                                                                                                      | Works with |
| -------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------- |
| none     | no     | [Core](../../../../packages/core/README.md), [Accounts module](../../../../packages/module-accounts/README.md), [Auth module](../../../../packages/module-auth/README.md), [REST transport](../../../../packages/transport-rest/README.md) | none       |

<!-- src: examples/portal/apps/portal/package.json:3-4, examples/portal/apps/portal/src/app.ts:1-3, examples/portal/apps/portal/src/modules.ts:1-5 -->

<!-- table:end -->

A complete example app: sign-up, sign-in and sign-out for people, served over REST, composed from the [Accounts module](../../../../packages/module-accounts/README.md), the [Auth module](../../../../packages/module-auth/README.md) and the [REST transport](../../../../packages/transport-rest/README.md).

<!-- src: examples/portal/apps/portal/src/modules.ts:1-5, examples/portal/apps/portal/src/app.ts:5-9, examples/portal/README.md:3-4 -->

## Why use it

- The app value is typed: a misspelt action id fails to compile.
- The accounts and auth actions are present: `auth.signUp`, `auth.login`, `auth.logout` and `accounts.register`.
- Sign-up, sign-in and sign-out run in the request itself, not as queued jobs.
- The generated API version equals the newest version the app declares.

<!-- src: examples/portal/apps/portal/src/app.test-d.ts:14-30, examples/portal/apps/portal/test/generated.test.ts:5-8, packages/module-auth/src/actions/sign-up.ts:27 -->

## What it adds

### Entry points

<!-- table:entry-points package=examples/portal/apps/portal (written by pnpm docs:tables) -->

| Import                          | Main exports                  | What they give you                                            |
| ------------------------------- | ----------------------------- | ------------------------------------------------------------- |
| `@keelwerk-examples/app-portal` | `portal`, `Portal`, `version` | The composed app, its type, and the package's version string. |

<!-- src: examples/portal/apps/portal/package.json:6-13, examples/portal/apps/portal/src/index.ts:1-3, examples/portal/apps/portal/src/app.ts:5-12, examples/portal/apps/portal/src/version.ts:1 -->

<!-- table:end -->

### Commands

<!-- table:commands package=examples/portal/apps/portal (written by pnpm docs:tables) -->

This package has no command line commands.

<!-- src: examples/portal/apps/portal/package.json:6-13 -->

<!-- table:end -->

### Other parts

<!-- table:parts package=examples/portal/apps/portal (written by pnpm docs:tables) -->

| Part        | Kind         | Plugs into | What it does                                                                      |
| ----------- | ------------ | ---------- | --------------------------------------------------------------------------------- |
| `portalApi` | API versions | the app    | Declares one API version.                                                         |
| `modules`   | module list  | the app    | Lists the Accounts module, the Auth module and the REST transport, in that order. |

<!-- src: examples/portal/apps/portal/src/api-versions.ts:3, examples/portal/apps/portal/src/modules.ts:5, examples/portal/apps/portal/src/keelwerk.generated.ts:12 -->

<!-- table:end -->

## Use it

This package is not published to npm; apps in this repository use it from the workspace.

```ts
import { type AppType, defineApp } from '@keelwerk/core';
import { portalApi } from './api-versions.ts';
import { modules } from './modules.ts';

const portalDef = defineApp({
  id: 'portal',
  modules,
  api: portalApi,
});

export interface Portal extends AppType<typeof portalDef> {}
export const portal: Portal = portalDef;
```

- The app id is `portal`; `defineApp` puts the core module first, then your modules.
- The deployment files that run the app sit beside it in the [Portal](../../README.md) folder.

<!-- src: examples/portal/apps/portal/src/app.ts:1-12, examples/portal/apps/portal/src/modules.ts:5, packages/core/src/dsl/define-app.ts:79, examples/portal/README.md:6-11 -->

## Flows

<!-- table:flows package=examples/portal/apps/portal (written by pnpm docs:tables) -->

This package has no flows of its own; its actions and requests are served by the modules it lists.

<!-- src: examples/portal/apps/portal/src/modules.ts:5, examples/portal/apps/portal/src/app.ts:5-9 -->

<!-- table:end -->

## Error codes

<!-- table:declared-errors package=examples/portal/apps/portal (written by pnpm docs:tables) -->

This package declares no error codes of its own; it answers with the codes of the modules it lists.

<!-- src: examples/portal/apps/portal/src/app.ts:5-12 -->

<!-- table:end -->

The endings every call shares are listed in [Life of an action call](../../../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings package=examples/portal/apps/portal (written by pnpm docs:tables) -->

This package has no settings of its own; it takes the Auth module's settings, such as `addressAttemptsPerMinute` (default 10 attempts per minute per address).

<!-- src: examples/portal/apps/portal/src/app.ts:5-12 -->

<!-- table:end -->

### Fixed limits

The Auth module limits attempts per client address by default to 10 per minute (setting `addressAttemptsPerMinute`).

<!-- src: packages/module-auth/src/config.ts:24, examples/portal/apps/portal/test/address-limit.test.ts:15 -->

## Related packages

<!-- table:related package=examples/portal/apps/portal (written by pnpm docs:tables) -->

| Package                                                           | Relation | What it adds here                                                    |
| ----------------------------------------------------------------- | -------- | -------------------------------------------------------------------- |
| [Core](../../../../packages/core/README.md)                       | needs    | Provides `defineApp`, `defineApiVersions` and the core module.       |
| [Accounts module](../../../../packages/module-accounts/README.md) | needs    | Provides the person's profile and `accounts.register`.               |
| [Auth module](../../../../packages/module-auth/README.md)         | needs    | Provides credentials, `auth.signUp`, `auth.login` and `auth.logout`. |
| [REST transport](../../../../packages/transport-rest/README.md)   | needs    | Serves the app's actions over REST.                                  |

<!-- src: examples/portal/apps/portal/src/app.ts:1, examples/portal/apps/portal/src/api-versions.ts:1, examples/portal/apps/portal/src/modules.ts:1-5, examples/portal/apps/portal/src/app.test-d.ts:14-20 -->

<!-- table:end -->
