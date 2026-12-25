# @keelwerk/core

<!-- page: template=package-readme/1 head=a1eff492 -->

<!-- table:card package=core (written by pnpm docs:tables) -->

| Category | On npm | Needs | Works with |
| -------- | ------ | ----- | ---------- |
| ⬢ Kernel | yes    | none  | none       |

<!-- src: packages/core/package.json:17-17, packages/core/package.json:83-94 -->

<!-- table:end -->

The kernel of keelwerk: the definers a module is written in, the registry that checks an app, the invoker that runs calls, and the core module every app mounts.

<!-- src: packages/core/src/index.ts:197-268, packages/core/src/invoker/create-invoker.ts:202-265, packages/core/src/core-module/module.ts:61-115 -->

## Why use it

- A change to the public interface that keelwerk cannot describe counts as breaking, so a silent break never passes the check.
- The version ledger only grows at its end: an older or equal version is refused.
- A call with no rule that allows it is refused, and the refusal names the rules that would have had to hold.
- An anonymous caller of an action that is not public is told to sign in.
- A closed feature gate refuses a call, also one made from another command's decision, and writes nothing.

<!-- src: packages/core/src/api-versions/diff-surfaces-fails-closed.test.ts:1, packages/core/src/api-versions/api-version-ledger.test.ts:1, packages/core/src/authorization/evaluate-gate.test.ts:1, packages/core/src/invoker/create-invoker.test.ts:1, packages/testing/test/kernel/gated-invoke.test.ts:1 -->

## What it adds

### Entry points

| Import                    | Main exports                                                                                                        | What they give you                                                                                                                                |
| ------------------------- | ------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@keelwerk/core`          | `defineApp`, `defineModule`, `defineModuleBase`, `defineEntity`, `defineApiVersions`                                | Build an app from modules, a module from its parts, an entity, and the API versions of an app.                                                    |
| `@keelwerk/core`          | `buildRegistry`, `deriveSurface`, `compositionReport`, `checkSelection`                                             | Check what an app declares, derive its public interface at one version, report its composition, and check a request selection against the limits. |
| `@keelwerk/core`          | `diffSurfaces`, `checkLedger`, `appendLedgerEntry`                                                                  | Compare two surfaces, check the version ledger against the app, and add a newer version to it.                                                    |
| `@keelwerk/core`          | `startRuntime`                                                                                                      | Boots a process in the phases compose, setup, connect, migrate, start and listen, and returns the `Runtime`.                                      |
| `@keelwerk/core`          | `createInvoker`, `runCommand`, `createKeyService`, `redecide`                                                       | The entry point for calls, the write path of a command, the keys of a scope, and a read-only re-run of a recorded command.                        |
| `@keelwerk/core/wire`     | `toWire`, `fromWire`, `encodeFilter` and the codecs                                                                 | Turn values to and from their wire form.                                                                                                          |
| `@keelwerk/core/ledger`   | `ledgerFile`, `readLedger`, `encodeLedgerRecord`, `parseLedgerLine`                                                 | Keep append-only canonical JSON lines of records, and read them back.                                                                             |
| `@keelwerk/core/crypto`   | `sha256`, `hmacSha256`, `timingSafeEqual`, `verifySignature`                                                        | Hashes, a keyed hash, a constant-time comparison and signature checks.                                                                            |
| `@keelwerk/core/manifest` | `scanModuleDirectory`, `renderModuleManifest`, `checkModuleManifest`, `writeModuleManifest`                         | Scan a module's `src` file names, render `module.generated.ts`, check a committed file and write it.                                              |
| `@keelwerk/core/http`     | `readBoundedBody`, `decodeInput`, `signalOf`, `statusOfError`, `closeCodeOfError`, `encodeFrame`, `applyCookieHint` | What a transport needs: a bounded body read, input decoding, the call's signal, error-to-status and close-code maps, frames and the cookie hint.  |
| `@keelwerk/core/replay`   | `redecide`, `driveDecision`, `readAsOfPosition`, `rebuildFromChain`, `seedRows`                                     | Re-decide a recorded command against rows as of a position, and rebuild rows from an event chain.                                                 |

<!-- src: packages/core/package.json:17-47, packages/core/src/index.ts:21-32, packages/core/src/index.ts:197-268, packages/core/src/index.ts:553, packages/core/src/index.ts:600, packages/core/src/index.ts:883, packages/core/src/index.ts:924, packages/core/src/index.ts:1055-1067, packages/core/src/index.ts:1139, packages/core/src/wire/index.ts:1-13, packages/core/src/ledger/index.ts:1-5, packages/core/src/crypto/index.ts:1-6, packages/core/src/manifest/index.ts:1-10, packages/core/src/http/index.ts:1-20, packages/core/src/replay/index.ts:1-16 -->

### Commands

This package has no commands; it is a library, not a command line tool.

<!-- src: packages/core/package.json:1-30 -->

### Other parts

The package ships the core module, which every app mounts as its first module. Its actions, data, rules, extension points and reactions follow.

<!-- src: packages/core/src/core-module/module.ts:61-115, packages/core/src/core-module/base.ts:25-52 -->

#### Core module actions

<!-- table:actions module=core (written by pnpm docs:tables) -->

| Action                      | Kind           | Principal                     | Runs  | What it does                                                                                      |
| --------------------------- | -------------- | ----------------------------- | ----- | ------------------------------------------------------------------------------------------------- |
| `core.apiUsage`             | query          | `operator`                    | sync  | Counts requests per backend, tenant, API version, transport and item over a span of days.         |
| `core.backend.create`       | entity command | `operator`                    | sync  | Creates a backend at deployment scope; the runtime checks its settings first.                     |
| `core.capabilities`         | query          | public                        | sync  | Lists the protocols the process serves and the API versions of the app.                           |
| `core.composition`          | query          | `operator`                    | sync  | Reports modules, contributions, extension points, rules and problems.                             |
| `core.consumerList`         | query          | `operator`                    | sync  | Lists the lease row of every consumer and the parked streams of each namespace, 1000 of each.     |
| `core.discardJob`           | command        | `operator`                    | sync  | Removes one dead job and fails its own accepted receipt; answers whether one existed.             |
| `core.effectStatus`         | query          | `user`, `service`, `operator` | sync  | Answers the status of one effect that the caller's own command requested.                         |
| `core.effectStatusWatch`    | subscription   | `user`, `service`, `operator` | sync  | Streams the status of one or more listed effects the caller requested, then every change.         |
| `core.eraseSubject`         | command        | `operator`                    | async | Starts the erasure of one data subject of a tenant.                                               |
| `core.flag.evaluate`        | query          | public                        | sync  | Answers one client flag, for the caller's own context, as a document.                             |
| `core.flag.restoreRules`    | entity command | `operator`                    | sync  | Swaps the targeting of a flag with its previous rule set.                                         |
| `core.flag.set`             | entity command | `operator`                    | sync  | Writes the targeting of a flag for one backend or the whole deployment.                           |
| `core.introspect`           | query          | any signed-in principal       | sync  | Answers the app's surface at the session's API version.                                           |
| `core.jobExplanation`       | query          | `operator`                    | sync  | Explains why one job waits, with the job when the queue keeps it.                                 |
| `core.jobLanes`             | query          | `operator`                    | sync  | Answers the busiest lanes of every namespace, at most 1000.                                       |
| `core.jobList`              | query          | `operator`                    | sync  | Lists the jobs of one state, dead letters by default, never their input.                          |
| `core.jobStats`             | query          | `operator`                    | sync  | Answers the statistics per queue and capability set of every namespace.                           |
| `core.me`                   | query          | public                        | sync  | Answers the caller's principal and its effective rules.                                           |
| `core.operatorToken.issue`  | entity command | `operator`                    | sync  | Issues an operator token, valid 12 hours unless `ttl` says otherwise, and returns it once.        |
| `core.operatorToken.revoke` | entity command | `operator`                    | sync  | Stops an operator token from authenticating; a second revoke changes nothing.                     |
| `core.pauseQueue`           | command        | `operator`                    | sync  | Pauses a queue for a namespace or all, for one scope or all, until it is resumed.                 |
| `core.quota.set`            | entity command | `operator`                    | sync  | Sets one tenant's limit for one quota dimension, or removes it with `default`.                    |
| `core.replayJob`            | command        | `operator`                    | sync  | Puts one dead job back in its queue with its attempts started again; answers whether one existed. |
| `core.resumeQueue`          | command        | `operator`                    | sync  | Removes the pause of exactly one queue, namespace and scope; answers whether one existed.         |
| `core.retireApiVersion`     | command        | `operator`                    | sync  | Re-pins every backend and tenant pinned below the floor once a version is past its sunset.        |
| `core.tenant.create`        | entity command | `operator`                    | sync  | Creates a tenant at deployment scope; its host names become domain rows.                          |
| `core.tenant.enter`         | entity command | `operator`                    | sync  | Records an operator's entry into an active tenant, with a reason.                                 |
| `core.tenant.setApiVersion` | entity command | `operator`                    | sync  | Pins a tenant to a dated API version.                                                             |
| `core.unparkStream`         | command        | `operator`                    | sync  | Replays one parked stream through the consumers worker of this process; answers where it began.   |

<!-- src: packages/core/src/core-module/module.ts:61-115, packages/core/src/core-module/actions/api-usage.ts:15-29, packages/core/src/core-module/actions/backend/create.ts:14-47, packages/core/src/core-module/actions/capabilities.ts:5-11, packages/core/src/core-module/actions/composition.ts:10-16, packages/core/src/core-module/actions/effect-status.ts:18-32, packages/core/src/core-module/actions/effect-status-watch.ts:14-23, packages/core/src/core-module/actions/erase-subject.ts:21-37, packages/core/src/core-module/actions/flag/evaluate.ts:11-21, packages/core/src/core-module/actions/flag/restore-rules.ts:12-39, packages/core/src/core-module/actions/flag/set.ts:12-30, packages/core/src/core-module/actions/introspect.ts:6-12, packages/core/src/core-module/actions/job-explanation.ts:16-27, packages/core/src/core-module/actions/job-lanes.ts:14-26, packages/core/src/core-module/actions/job-list.ts:15-28, packages/core/src/core-module/actions/job-stats.ts:16-28, packages/core/src/core-module/actions/me.ts:3-10, packages/core/src/core-module/actions/operator-token/issue.ts:13-35, packages/core/src/core-module/actions/operator-token/revoke.ts:4-17, packages/core/src/core-module/actions/quota/set.ts:12-27, packages/core/src/core-module/actions/retire-api-version.ts:19-33, packages/core/src/core-module/actions/tenant/create.ts:12-30, packages/core/src/core-module/actions/tenant/enter.ts:9-21, packages/core/src/core-module/actions/tenant/set-api-version.ts:25-38, packages/core/src/core-module/actions/pause-queue.ts:23-36, packages/core/src/core-module/actions/resume-queue.ts:21-33, packages/core/src/core-module/actions/discard-job.ts:15-26, packages/core/src/core-module/actions/replay-job.ts:15-26, packages/core/src/core-module/actions/consumer-list.ts:13-20, packages/core/src/core-module/actions/unpark-stream.ts:16-30 -->

<!-- table:end -->

The core entities also carry the generated reads their definitions leave on. Rules decide who may call them.

<!-- src: packages/core/src/core-module/entities/backend.ts:3-18, packages/core/src/core-module/entities/tenant.ts:3-26 -->

#### Core module data

<!-- table:entities module=core (written by pnpm docs:tables) -->

| Entity                | Id prefix | History | Data subject | Table                   | What it holds                                                                          |
| --------------------- | --------- | ------- | ------------ | ----------------------- | -------------------------------------------------------------------------------------- |
| `core.backend`        | `bknd`    | `chain` | `none`       | `core__backend`         | A backend: name, app, placement, API version, settings and status.                     |
| `core.commandReceipt` | `rcpt`    | `state` | `none`       | `core__command_receipt` | The stored answer of a command under its command id.                                   |
| `core.domain`         | `dom`     | `chain` | `none`       | `core__domain`          | A host name that leads to one tenant of one backend.                                   |
| `core.effect`         | `eff`     | `chain` | `none`       | `core__effect`          | An effect a decision asked for, its status, attempts and outcome.                      |
| `core.flag`           | `flg`     | `chain` | `none`       | `core__flag`            | The targeting of one flag for a backend or the deployment, and the rule set before it. |
| `core.namespace`      | `nsp`     | `chain` | `none`       | `core__namespace`       | A storage namespace of a placement, for the deployment or one tenant.                  |
| `core.operatorToken`  | `otk`     | `chain` | `none`       | `core__operator_token`  | An operator token: label, public id, verifier, expiry and revocation.                  |
| `core.placement`      | `plc`     | `chain` | `none`       | `core__placement`       | A named placement: its adapter and strategy.                                           |
| `core.process`        | `proc`    | `state` | `none`       | `core__process`         | A running process: node, roles, build, state and heartbeat.                            |
| `core.quota`          | `qta`     | `chain` | `none`       | `core__quota`           | One tenant's override of one quota dimension.                                          |
| `core.tenant`         | `tnt`     | `chain` | `none`       | `core__tenant`          | A tenant: backend, name, placement, API version, host names and status.                |
| `core.tenantConfig`   | `tcfg`    | `chain` | `none`       | `core__tenant_config`   | One tenant's settings of one module, secrets sealed under the tenant's key.            |

<!-- src: packages/core/src/core-module/entities/backend.ts:3-18, packages/core/src/core-module/entities/command-receipt.ts:33-58, packages/core/src/core-module/entities/domain.ts:3-13, packages/core/src/core-module/entities/effect.ts:36-72, packages/core/src/core-module/entities/flag.ts:11-24, packages/core/src/core-module/entities/namespace.ts:3-14, packages/core/src/core-module/entities/operator-token.ts:3-16, packages/core/src/core-module/entities/placement.ts:3-12, packages/core/src/core-module/entities/process.ts:3-18, packages/core/src/core-module/entities/quota.ts:11-24, packages/core/src/core-module/entities/tenant.ts:3-26, packages/core/src/core-module/entities/tenant-config.ts:12-33, packages/core/src/dsl/define-entity.ts:167-199 -->

<!-- table:end -->

The module also declares the stream `core.effectAttempt`: one record per attempt to run an effect, keyed by the effect, holding the process, build, attempt number, times and the error's kind, code, retry flag, wait and request id only.

<!-- src: packages/core/src/core-module/streams/effect-attempt.ts:55-71 -->

#### Core module events

<!-- table:events module=core (written by pnpm docs:tables) -->

| Event                       | Data     | What it means                                  |
| --------------------------- | -------- | ---------------------------------------------- |
| `core.tenant.entered`       | `reason` | An operator entered the tenant, with a reason. |
| `core.tenant.hookCompleted` | `hook`   | A lifecycle hook of the tenant ran to its end. |
| `core.tenant.hookFailed`    | `hook`   | A lifecycle hook of the tenant failed.         |

<!-- src: packages/core/src/core-module/entities/tenant.ts:12-21 -->

<!-- table:end -->

#### Core module rules

<!-- table:rules module=core (written by pnpm docs:tables) -->

| Rule                              | Effect | Applies to                                 | Principal                               | What it means                                                                   |
| --------------------------------- | ------ | ------------------------------------------ | --------------------------------------- | ------------------------------------------------------------------------------- |
| `core.apiUsage.operators`         | allow  | `core.apiUsage`                            | `operator`                              | Operators read the API usage.                                                   |
| `core.backend.operators`          | allow  | every action of `core.backend`             | `operator`                              | Operators manage the backend rows.                                              |
| `core.commandReceipt.submitter`   | allow  | `get` and `watch` of `core.commandReceipt` | `user`, `service`, `operator`, `system` | The submitter reads its own receipt.                                            |
| `core.composition.operators`      | allow  | `core.composition`                         | `operator`                              | Operators read the composition report.                                          |
| `core.consumerList.operators`     | allow  | `core.consumerList`                        | `operator`                              | Operators list consumers and parked streams.                                    |
| `core.discardJob.operators`       | allow  | `core.discardJob`                          | `operator`                              | Operators discard dead letters.                                                 |
| `core.domain.operators`           | allow  | every action of `core.domain`              | `operator`                              | Operators manage the domain rows.                                               |
| `core.effectStatus.signedIn`      | allow  | `core.effectStatus`                        | `user`, `service`, `operator`           | A signed-in principal reads the status of effects its own commands requested.   |
| `core.effectStatusWatch.signedIn` | allow  | `core.effectStatusWatch`                   | `user`, `service`, `operator`           | A signed-in principal watches the status of effects its own commands requested. |
| `core.eraseSubject.operators`     | allow  | `core.eraseSubject`                        | `operator`                              | Operators erase the data subjects of a tenant they entered.                     |
| `core.flag.operators`             | allow  | every action of `core.flag`                | `operator`                              | Operators manage the flag targeting.                                            |
| `core.introspect.signedIn`        | allow  | `core.introspect`                          | `user`, `service`, `operator`           | Any signed-in principal reads the API surface.                                  |
| `core.jobExplanation.operators`   | allow  | `core.jobExplanation`                      | `operator`                              | Operators ask why a job waits.                                                  |
| `core.jobLanes.operators`         | allow  | `core.jobLanes`                            | `operator`                              | Operators read the busiest lanes.                                               |
| `core.jobList.operators`          | allow  | `core.jobList`                             | `operator`                              | Operators list the jobs of the queues.                                          |
| `core.jobStats.operators`         | allow  | `core.jobStats`                            | `operator`                              | Operators read the queue statistics.                                            |
| `core.operatorToken.operators`    | allow  | every action of `core.operatorToken`       | `operator`                              | Operators issue, list and revoke operator tokens.                               |
| `core.pauseQueue.operators`       | allow  | `core.pauseQueue`                          | `operator`                              | Operators pause queues.                                                         |
| `core.quota.operators`            | allow  | every action of `core.quota`               | `operator`                              | Operators manage the quota overrides.                                           |
| `core.replayJob.operators`        | allow  | `core.replayJob`                           | `operator`                              | Operators replay dead letters.                                                  |
| `core.resumeQueue.operators`      | allow  | `core.resumeQueue`                         | `operator`                              | Operators resume queues.                                                        |
| `core.retireApiVersion.operators` | allow  | `core.retireApiVersion`                    | `operator`                              | Operators retire API versions.                                                  |
| `core.tenant.operators`           | allow  | every action of `core.tenant`              | `operator`                              | Operators manage the tenant rows.                                               |
| `core.unparkStream.operators`     | allow  | `core.unparkStream`                        | `operator`                              | Operators unpark parked streams.                                                |

<!-- src: packages/core/src/core-module/module.ts:90-115, packages/core/src/core-module/policies/api-usage/operators.ts:4-12, packages/core/src/core-module/policies/backend/operators.ts:4-14, packages/core/src/core-module/policies/command-receipt/submitter.ts:12-25, packages/core/src/core-module/policies/composition/operators.ts:4-12, packages/core/src/core-module/policies/domain/operators.ts:4-14, packages/core/src/core-module/policies/effect-status/signed-in.ts:4-13, packages/core/src/core-module/policies/effect-status-watch/signed-in.ts:4-13, packages/core/src/core-module/policies/erase-subject/operators.ts:11-21, packages/core/src/core-module/policies/flag/operators.ts:4-9, packages/core/src/core-module/policies/introspect/signed-in.ts:4-13, packages/core/src/core-module/policies/job-explanation/operators.ts:7-15, packages/core/src/core-module/policies/job-lanes/operators.ts:7-15, packages/core/src/core-module/policies/job-list/operators.ts:7-15, packages/core/src/core-module/policies/job-stats/operators.ts:7-15, packages/core/src/core-module/policies/operator-token/operators.ts:4-14, packages/core/src/core-module/policies/quota/operators.ts:4-14, packages/core/src/core-module/policies/retire-api-version/operators.ts:4-12, packages/core/src/core-module/policies/tenant/operators.ts:4-14, packages/core/src/core-module/policies/pause-queue/operators.ts:7-15, packages/core/src/core-module/policies/resume-queue/operators.ts:7-15, packages/core/src/core-module/policies/discard-job/operators.ts:7-15, packages/core/src/core-module/policies/replay-job/operators.ts:7-15, packages/core/src/core-module/policies/consumer-list/operators.ts:7-15, packages/core/src/core-module/policies/unpark-stream/operators.ts:7-15 -->

<!-- table:end -->

#### Core module parts

<!-- table:parts module=core (written by pnpm docs:tables) -->

| Part                   | Kind                               | Plugs into            | What it does                                                                 |
| ---------------------- | ---------------------------------- | --------------------- | ---------------------------------------------------------------------------- |
| `transports`           | extension point, set               | the core module       | Holds the transports an app serves.                                          |
| `principalResolvers`   | extension point, ordered           | the core module       | Holds the resolvers that turn credentials into a principal.                  |
| `principalEnrichers`   | extension point, set               | the core module       | Holds the enrichers that add to a resolved principal.                        |
| `invocationMiddleware` | extension point, ordered           | the core module       | Holds the admission rules every call passes.                                 |
| `erasureReach`         | extension point, set               | the core module       | Holds the reach of an erasure into a module's data.                          |
| `liveHub`              | extension point, single (optional) | the core module       | Holds the live hub that runs subscription plans.                             |
| `liveCarriers`         | extension point, set               | the core module       | Holds the carriers that keep live connections.                               |
| `syncDomains`          | reaction, inline                   | `core.tenant.created` | Makes the domain rows of a new tenant equal its host names.                  |
| `syncDomainsOnChange`  | reaction, inline                   | `core.tenant.changed` | Makes the domain rows equal the host names when a tenant gains or loses one. |
| `core.effectAttempt`   | stream                             | `core.effect`         | Keeps one record per attempt to run an effect.                               |
| `coreQuotas`           | quotas                             | the core module       | Declares the ten tenant-level quota dimensions listed under fixed limits.    |

<!-- src: packages/core/src/core-module/base.ts:25-52, packages/core/src/core-module/reactions/sync-domains.ts:8-15, packages/core/src/core-module/reactions/sync-domains-on-change.ts:5-12, packages/core/src/core-module/streams/effect-attempt.ts:55-71, packages/core/src/core-module/core-quotas.ts:5-16, packages/core/src/runtime/answer-consumer-list.ts:4 -->

<!-- table:end -->

## Use it

Install it with `pnpm add @keelwerk/core`.

```ts
import { defineApp } from '@keelwerk/core';
import { accounts } from '@keelwerk/module-accounts';
import { apiKeys } from '@keelwerk/module-api-keys';
import { auth } from '@keelwerk/module-auth';

export const shipped = defineApp({
  id: 'shipped',
  modules: [accounts, auth, apiKeys] as const,
});
```

- `defineApp` puts the core module first, builds the registry once and refuses an app whose registry holds an error problem with `core.internal`. Two selected modules that provide one contract, and a declared rule id that starts with `core.ownModule.`, are such problems.
- `startRuntime(deployment, options)` boots a process; its phases run in order and a failing phase closes what the earlier ones opened. A process refuses to start when an extension point has fewer fillers than it needs: fill it, or declare `min: 0` on it.
- Every call enters through `createInvoker`; see [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

<!-- src: packages/core/src/dsl/define-app.ts:1-60, packages/core/src/runtime/start-runtime.ts:56-62, packages/core/src/invoker/create-invoker.ts:202-265, examples/portal/apps/portal/test/data-subject-indexes.test.ts:30-33, packages/core/src/registry/compose-app.ts:12-20 , packages/core/src/dsl/define-app.ts:87-97, packages/core/src/registry/check-contract-providers.ts:12-33, packages/core/src/registry/check-own-module-rule-ids.ts:11-25, packages/core/src/runtime/compose-phase.ts:59-69 -->

## Flows

<!-- table:flows package=core (written by pnpm docs:tables) -->

| Flow                                                                                                                  | Starts when                                         | Endings                     |
| --------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- | --------------------------- |
| [Diff two surfaces for a version change](../../docs/concepts/diff-two-surfaces-for-a-version-change.md)               | A tool compares two surfaces                        | 2: 2 ok                     |
| [Check and append the API version ledger](../../docs/concepts/check-and-append-the-api-version-ledger.md)             | A tool calls the ledger functions                   | 4: 3 ok, 1 refused          |
| [Translate a call across versions](../../docs/concepts/translate-a-call-across-versions.md)                           | A call at an older version                          | 6: 3 refused, 3 other       |
| [Count API version usage](../../docs/concepts/count-api-usage.md)                                                     | A call is admitted                                  | 4: 2 ok, 2 other            |
| [Normalize and override authorization rules](../../docs/concepts/normalize-and-override-authorization-rules.md)       | An app declares its rules                           | 7: 6 refused, 1 other       |
| [Decide with authorization rules](../../docs/concepts/decide-with-authorization-rules.md)                             | A call reaches the rules                            | 7: 6 refused, 1 other       |
| [Admit a call against quotas](../../docs/concepts/admit-a-call-against-quotas.md)                                     | A call reaches admit                                | 7: 2 refused, 5 other       |
| [Cache and hold quota tokens](../../docs/concepts/cache-and-hold-quota-tokens.md)                                     | A request takes its rate tokens                     | 8: 4 refused, 4 other       |
| [Read a limit from the quota cache](../../docs/concepts/read-a-limit-from-the-quota-cache.md)                         | A call asks for a quota limit                       | 3: 2 refused, 1 other       |
| [Create a backend](../../docs/concepts/create-a-backend.md)                                                           | A caller calls createBackend                        | 3: 1 ok, 1 refused, 1 other |
| [Check the configuration of a backend](../../docs/concepts/check-the-configuration-of-a-backend.md)                   | createBackend checks config                         | 3: 2 refused, 1 other       |
| [Check the values of a configuration](../../docs/concepts/check-the-values-of-a-configuration.md)                     | A module's values are checked                       | 8: 6 refused, 2 other       |
| [Change the configuration of a tenant](../../docs/concepts/change-the-configuration-of-a-tenant.md)                   | A caller calls a module's config.set                | 7: 1 ok, 6 refused          |
| [Read the configuration of a tenant](../../docs/concepts/read-the-configuration-of-a-tenant.md)                       | A caller calls a module's config.get                | 4: 1 ok, 3 refused          |
| [Assemble the control store](../../docs/concepts/assemble-the-control-store.md)                                       | The runtime calls createControlStore                | 1: 1 ok                     |
| [Run a control command](../../docs/concepts/run-a-control-command.md)                                                 | The runtime runs a control command                  | 4: 1 ok, 2 refused, 1 other |
| [Hold and restore a backend](../../docs/concepts/hold-and-restore-a-backend.md)                                       | A call or job reaches a tenant                      | 2: 1 refused, 1 other       |
| [Register placements and processes](../../docs/concepts/register-placements-and-processes.md)                         | The runtime connects at start                       | 4: 1 ok, 3 refused          |
| [Run retention and re-enqueue unsettled effects](../../docs/concepts/run-retention-and-reenqueue-effects.md)          | A restore or rebuild reaches a scope                | 3: 2 ok, 1 other            |
| [Record a retention run](../../docs/concepts/record-a-retention-run.md)                                               | A caller records or lists runs                      | 3: 2 ok, 1 refused          |
| [Define an app from definers](../../docs/concepts/define-an-app-from-definers.md)                                     | A module file calls its definers                    | 8: 1 ok, 7 refused          |
| [Define the API versions of an app](../../docs/concepts/define-the-api-versions-of-an-app.md)                         | A developer calls defineApiVersions                 | 6: 1 ok, 5 refused          |
| [Compose modules into an app](../../docs/concepts/compose-modules-into-an-app.md)                                     | defineApp hands over its app                        | 2: 1 ok, 1 refused          |
| [Build the registry](../../docs/concepts/build-the-registry.md)                                                       | defineApp builds the registry                       | 3: 2 ok, 1 refused          |
| [Build schedule entries](../../docs/concepts/build-schedule-entries.md)                                               | The registry reads a module schedule                | 7: 1 ok, 6 other            |
| [Check an app before start](../../docs/concepts/check-an-app-before-start.md)                                         | defineApp runs the checks                           | 5: 5 other                  |
| [Check the identifier grammar of an app](../../docs/concepts/check-the-identifier-grammar-of-an-app.md)               | buildRegistry runs the grammar check                | 6: 6 other                  |
| [Redecide after a definition change](../../docs/concepts/redecide-after-a-definition-change.md)                       | A caller redecides a command id                     | 8: 3 ok, 5 refused          |
| [Check version changes of an app](../../docs/concepts/check-version-changes-of-an-app.md)                             | defineApp checks the version changes                | 6: 6 other                  |
| [Run an invoke effect](../../docs/concepts/run-an-invoke-effect.md)                                                   | A decision invokes a command                        | 5: 3 refused, 2 other       |
| [Check an invoke effect](../../docs/concepts/check-an-invoke-effect.md)                                               | A decision invokes a command                        | 5: 4 refused, 1 other       |
| [Authorize an invoke effect](../../docs/concepts/authorize-an-invoke-effect.md)                                       | An invoke effect passed its checks                  | 7: 5 refused, 2 other       |
| [Run an invoked command in the unit](../../docs/concepts/run-an-invoked-command-in-the-unit.md)                       | An invoked command is cleared to run                | 5: 1 refused, 4 other       |
| [Run an effect job](../../docs/concepts/run-an-effect-job.md)                                                         | A worker takes an effect job                        | 5: 5 other                  |
| [Begin an effect attempt](../../docs/concepts/begin-an-effect-attempt.md)                                             | An effect job needs an attempt                      | 7: 1 ok, 1 refused, 5 other |
| [Open the input of an effect attempt](../../docs/concepts/open-the-input-of-an-effect-attempt.md)                     | An attempt passed the row checks                    | 5: 1 refused, 4 other       |
| [Pause a queue](../../docs/concepts/pause-a-queue.md)                                                                 | An operator calls core.pauseQueue                   | 5: 1 ok, 4 refused          |
| [Inspect the queues](../../docs/concepts/inspect-the-queues.md)                                                       | An operator calls a job query                       | 6: 2 ok, 4 refused          |
| [Perform an effect executor](../../docs/concepts/perform-an-effect-executor.md)                                       | An attempt began and holds its input                | 6: 2 refused, 4 other       |
| [End an effect attempt](../../docs/concepts/end-an-effect-attempt.md)                                                 | An attempt result is ready                          | 7: 2 ok, 2 refused, 3 other |
| [Settle after a failed end](../../docs/concepts/settle-after-a-failed-end.md)                                         | The end unit threw                                  | 6: 2 ok, 1 refused, 3 other |
| [Run an effect deadline job](../../docs/concepts/run-an-effect-deadline-job.md)                                       | A worker takes a deadline job                       | 4: 2 ok, 2 refused          |
| [Seal effect input and output](../../docs/concepts/seal-effect-input-and-output.md)                                   | A decision requests an effect                       | 8: 1 ok, 7 refused          |
| [Seal the output of an effect](../../docs/concepts/seal-the-output-of-an-effect.md)                                   | An executor answered                                | 5: 1 ok, 4 refused          |
| [Seal the input of a job](../../docs/concepts/seal-the-input-of-a-job.md)                                             | A command job is queued                             | 6: 1 ok, 5 refused          |
| [Settle an effect](../../docs/concepts/settle-an-effect.md)                                                           | A job settles an effect                             | 4: 1 refused, 3 other       |
| [Explain a command and its effects](../../docs/concepts/explain-a-command-and-its-effects.md)                         | An operator asks for a trace                        | 2: 1 ok, 1 refused          |
| [Run a reaction chain](../../docs/concepts/run-a-reaction-chain.md)                                                   | A decision's events are written                     | 5: 1 refused, 4 other       |
| [Refresh the process state cache](../../docs/concepts/refresh-the-process-state-cache.md)                             | A process reaction job opens                        | 5: 2 refused, 3 other       |
| [Plan the encryption of personal data](../../docs/concepts/plan-the-encryption-of-personal-data.md)                   | A read names a field in its condition               | 4: 2 refused, 2 other       |
| [Plan a prefix comparison](../../docs/concepts/plan-a-prefix-comparison.md)                                           | A startsWith on a personal field                    | 5: 4 refused, 1 other       |
| [Plan an equality comparison](../../docs/concepts/plan-an-equality-comparison.md)                                     | An equality test on a personal field                | 5: 4 refused, 1 other       |
| [Seal the personal values of a row](../../docs/concepts/seal-the-personal-values-of-a-row.md)                         | A row is inserted or updated                        | 5: 3 refused, 2 other       |
| [Open sealed rows and events](../../docs/concepts/open-sealed-rows-and-events.md)                                     | A read returns stored data                          | 1: 1 other                  |
| [Open a stored row](../../docs/concepts/open-a-stored-row.md)                                                         | A stored row is read                                | 4: 4 other                  |
| [Open stored events](../../docs/concepts/open-stored-events.md)                                                       | Events are read on a unit                           | 4: 4 other                  |
| [Open stored records](../../docs/concepts/open-stored-records.md)                                                     | Records of a stream are read                        | 5: 5 other                  |
| [Admit an erasure request](../../docs/concepts/admit-an-erasure-request.md)                                           | An erasure job reaches admission                    | 6: 4 refused, 2 other       |
| [Check the owner of a subject](../../docs/concepts/check-the-owner-of-a-subject.md)                                   | An own-subject erasure is admitted                  | 3: 2 refused, 1 other       |
| [Check the holds on an erasure](../../docs/concepts/check-the-holds-on-an-erasure.md)                                 | An erasure job asks for holds                       | 5: 4 refused, 1 other       |
| [Check the grant of an erasure](../../docs/concepts/check-the-grant-of-an-erasure.md)                                 | An erasure command is accepted                      | 4: 2 refused, 2 other       |
| [Erase a subject](../../docs/concepts/erase-a-subject.md)                                                             | An erasure job is taken                             | 1: 1 ok                     |
| [Start an erasure](../../docs/concepts/start-an-erasure.md)                                                           | A job of core.eraseSubject runs                     | 7: 1 ok, 5 refused, 1 other |
| [Record an erasure](../../docs/concepts/record-an-erasure.md)                                                         | An erasure job passed its checks                    | 3: 1 ok, 1 refused, 1 other |
| [Erase a stream](../../docs/concepts/erase-a-stream.md)                                                               | A stream of the subject is visited                  | 6: 6 other                  |
| [Erase the principals of a subject](../../docs/concepts/erase-the-principals-of-a-subject.md)                         | The principals of a subject are erased              | 1: 1 other                  |
| [Erase an effect](../../docs/concepts/erase-an-effect.md)                                                             | An effect names the subject                         | 2: 2 other                  |
| [Complete an erasure receipt](../../docs/concepts/complete-an-erasure-receipt.md)                                     | The last step of an erasure runs                    | 5: 2 refused, 3 other       |
| [Store and read through the storage contract](../../docs/concepts/store-and-read-through-the-storage-contract.md)     | A caller opens a unit                               | 6: 1 ok, 2 refused, 3 other |
| [Compile a flag and its gate](../../docs/concepts/compile-a-flag-and-its-gate.md)                                     | A flag row or a gated action                        | 6: 2 ok, 4 refused          |
| [Build a flag snapshot](../../docs/concepts/build-a-flag-snapshot.md)                                                 | A call builds its flag snapshot                     | 4: 4 ok                     |
| [Refuse at a closed gate](../../docs/concepts/refuse-at-a-closed-gate.md)                                             | A call reaches a gated action                       | 4: 3 refused, 1 other       |
| [Resolve flag targeting](../../docs/concepts/resolve-flag-targeting.md)                                               | The flag chain asks core.targeting                  | 7: 5 ok, 2 other            |
| [Refresh the flag targeting](../../docs/concepts/refresh-the-flag-targeting.md)                                       | A snapshot calls fresh                              | 7: 7 ok                     |
| [Follow the flag change feed](../../docs/concepts/follow-the-flag-change-feed.md)                                     | A refresh or a start follows the feed               | 2: 2 ok                     |
| [Answer a client flag document](../../docs/concepts/answer-a-client-flag-document.md)                                 | A caller asks core.flag.evaluate                    | 3: 2 ok, 1 refused          |
| [Read rows with a generated action](../../docs/concepts/read-rows-with-a-generated-action.md)                         | A generated read is invoked                         | 3: 2 refused, 1 other       |
| [Answer a draft with the interpreter](../../docs/concepts/answer-a-draft-with-the-interpreter.md)                     | A handler returns its draft                         | 7: 3 refused, 4 other       |
| [Check load visibility and authority](../../docs/concepts/check-load-visibility-and-authority.md)                     | A handler yields a load                             | 5: 4 refused, 1 other       |
| [Handle an HTTP exchange](../../docs/concepts/handle-an-http-exchange.md)                                             | A transport serves a request                        | 7: 1 ok, 5 refused, 1 other |
| [Answer an ask request](../../docs/concepts/answer-an-ask-request.md)                                                 | A handler asks a query                              | 6: 5 refused, 1 other       |
| [Answer a maybe request](../../docs/concepts/answer-a-maybe-request.md)                                               | A handler calls ifPresent                           | 4: 4 other                  |
| [Answer a load by its operation](../../docs/concepts/answer-a-load-by-its-operation.md)                               | A visible load is answered                          | 5: 4 refused, 1 other       |
| [Answer a query load](../../docs/concepts/answer-a-query-load.md)                                                     | A visible query load is answered                    | 6: 5 refused, 1 other       |
| [Answer a compute request](../../docs/concepts/answer-a-compute-request.md)                                           | A handler yields a compute                          | 6: 3 refused, 3 other       |
| [Answer a random or a perform request](../../docs/concepts/answer-a-random-or-a-perform-request.md)                   | A handler yields random or perform                  | 4: 3 refused, 1 other       |
| [Issue and reveal a secret](../../docs/concepts/issue-and-reveal-a-secret.md)                                         | A handler yields a secret request                   | 6: 4 refused, 2 other       |
| [Verify a secret token](../../docs/concepts/verify-a-secret-token.md)                                                 | A handler yields a verify                           | 4: 1 refused, 3 other       |
| [Create an invoker](../../docs/concepts/create-an-invoker.md)                                                         | A runtime builds the invoker                        | 3: 1 ok, 2 refused          |
| [Route a subscribe to a live plan](../../docs/concepts/route-a-subscribe-to-a-live-plan.md)                           | A caller iterates subscribe                         | 5: 2 ok, 1 refused, 2 other |
| [Set up a subscribe](../../docs/concepts/set-up-a-subscribe.md)                                                       | A subscribe starts its setup                        | 7: 4 refused, 3 other       |
| [Build the live view of a plan](../../docs/concepts/build-the-live-view-of-a-plan.md)                                 | The hub asks for a view of an entity                | 8: 1 ok, 6 refused, 1 other |
| [Check a live filter](../../docs/concepts/check-a-live-filter.md)                                                     | A live view gets a filter                           | 5: 1 ok, 4 refused          |
| [Check the resume token of a live view](../../docs/concepts/check-the-resume-token-of-a-live-view.md)                 | A plan has an after token or none                   | 4: 2 ok, 2 refused          |
| [Keep a live connection](../../docs/concepts/keep-a-live-connection.md)                                               | A subscribe has its source plan                     | 6: 4 ok, 2 refused          |
| [Find the session and scope of a call](../../docs/concepts/find-the-session-and-scope-of-a-call.md)                   | A stage needs the session of a call                 | 5: 1 ok, 3 refused, 1 other |
| [Watch an action for a result](../../docs/concepts/watch-an-action-for-a-result.md)                                   | A live kernel needs a watch action                  | 2: 2 ok                     |
| [Call through the edge](../../docs/concepts/call-through-the-edge.md)                                                 | A call or a subscribe is set up                     | 2: 2 ok                     |
| [Take and run a job batch](../../docs/concepts/take-and-run-a-job-batch.md)                                           | A fetcher wakes or its poll is due                  | 7: 1 ok, 6 other            |
| [Turn an error into a job outcome](../../docs/concepts/turn-an-error-into-a-job-outcome.md)                           | A job attempt fails with an error                   | 4: 1 refused, 3 other       |
| [Run a command](../../docs/concepts/run-a-command.md)                                                                 | A command reaches runCommand                        | 5: 4 refused, 1 other       |
| [Perform an effect in prepare](../../docs/concepts/perform-an-effect-in-prepare.md)                                   | prepare asks to perform an effect                   | 4: 3 refused, 1 other       |
| [Check and stage written items](../../docs/concepts/check-and-stage-written-items.md)                                 | A decision returns drafts                           | 8: 7 refused, 1 other       |
| [Check written rows against the item rules](../../docs/concepts/check-written-rows-against-item-rules.md)             | The unit has written the rows                       | 2: 1 refused, 1 other       |
| [Seal and open write-path data](../../docs/concepts/seal-and-open-write-path-data.md)                                 | A command opens its decision                        | 5: 4 refused, 1 other       |
| [Open sealed output and input](../../docs/concepts/open-sealed-output-and-input.md)                                   | A replay or a job opens stored data                 | 3: 2 refused, 1 other       |
| [Check source readiness](../../docs/concepts/check-source-readiness.md)                                               | A fetcher asks if a source is ready                 | 5: 5 other                  |
| [Drive the workers with a probe](../../docs/concepts/drive-the-workers-with-a-probe.md)                               | A test calls drainJobs                              | 2: 1 refused, 1 other       |
| [Derive the API surface](../../docs/concepts/derive-the-api-surface.md)                                               | A caller derives a surface                          | 2: 1 ok, 1 other            |
| [Derive a surface for an older version](../../docs/concepts/derive-a-surface-for-an-older-version.md)                 | A surface body reaches the version step             | 2: 2 ok                     |
| [Check a selection](../../docs/concepts/check-a-selection.md)                                                         | A transport checks a selection                      | 7: 6 refused, 1 other       |
| [Hash and report a surface](../../docs/concepts/hash-and-report-a-surface.md)                                         | A caller needs a hash, report or problems           | 4: 4 ok                     |
| [Build the manifest](../../docs/concepts/build-the-manifest.md)                                                       | A tool builds a module manifest                     | 1: 1 ok                     |
| [Place the files of a module](../../docs/concepts/place-the-files-of-a-module.md)                                     | A file path reaches the scan                        | 7: 6 ok, 1 other            |
| [Refuse two parts for one mount](../../docs/concepts/refuse-two-parts-for-one-mount.md)                               | A placed part reaches the second check              | 3: 3 ok                     |
| [Render the manifest text](../../docs/concepts/render-the-manifest-text.md)                                           | A scanned module is rendered                        | 2: 2 ok                     |
| [Check a committed manifest](../../docs/concepts/check-a-committed-manifest.md)                                       | A tool checks a manifest file                       | 7: 6 ok, 1 other            |
| [Write the manifest file](../../docs/concepts/write-the-manifest-file.md)                                             | A tool writes a manifest file                       | 4: 2 ok, 2 other            |
| [Start and stop the runtime](../../docs/concepts/start-and-stop-the-runtime.md)                                       | A process calls startRuntime                        | 6: 1 ok, 2 refused, 3 other |
| [Stop the runtime](../../docs/concepts/stop-the-runtime.md)                                                           | A caller calls Runtime.stop                         | 3: 2 ok, 1 other            |
| [Compute the work role](../../docs/concepts/compute-the-work-role.md)                                                 | The workers service starts                          | 2: 1 ok, 1 refused          |
| [Rebuild a scope](../../docs/concepts/rebuild-a-scope.md)                                                             | A caller calls control.rebuild                      | 4: 1 ok, 3 refused          |
| [Find departed scopes](../../docs/concepts/find-departed-scopes.md)                                                   | The restore check lists vanished marks              | 2: 2 other                  |
| [Resolve a relation reach](../../docs/concepts/resolve-a-relation-reach.md)                                           | core.me meets a relation quantifier                 | 2: 2 other                  |
| [Replay events into rows](../../docs/concepts/replay-events-into-rows.md)                                             | A re-decide replays a recorded command              | 7: 4 refused, 3 other       |
| [Replay the inline reactions of a command](../../docs/concepts/replay-the-inline-reactions-of-a-command.md)           | A re-decide has re-decided the command              | 3: 1 refused, 2 other       |
| [Refuse a read the replay cannot answer](../../docs/concepts/refuse-a-read-the-replay-cannot-answer.md)               | A replayed handler reads rows                       | 4: 3 refused, 1 other       |
| [Hold and record the replay ledger](../../docs/concepts/hold-and-record-the-replay-ledger.md)                         | The restore check calls replayLedger                | 2: 2 other                  |
| [Fire a schedule](../../docs/concepts/fire-a-schedule.md)                                                             | The runtime starts the schedule ticker              | 3: 3 ok                     |
| [Cancel schedule ticks at the stop deadline](../../docs/concepts/cancel-schedule-ticks-at-the-stop-deadline.md)       | The runtime stops the schedule ticker               | 3: 3 ok                     |
| [Run a schedule pass](../../docs/concepts/run-a-schedule-pass.md)                                                     | The ticker runs a pass for a namespace              | 4: 4 other                  |
| [Enqueue a schedule tick](../../docs/concepts/enqueue-a-schedule-tick.md)                                             | A backend task takes its due ticks                  | 7: 2 ok, 5 other            |
| [Seed schedule rows](../../docs/concepts/seed-schedule-rows.md)                                                       | A pass starts with seeding                          | 4: 4 other                  |
| [Manage keys and the ledger](../../docs/concepts/manage-keys-and-the-ledger.md)                                       | A caller needs a key or a ledger entry              | 1: 1 ok                     |
| [Issue and verify a token](../../docs/concepts/issue-and-verify-a-token.md)                                           | A caller asks the key service                       | 7: 4 ok, 2 refused, 1 other |
| [Reveal a secret](../../docs/concepts/reveal-a-secret.md)                                                             | A caller reveals a secret reference                 | 4: 2 ok, 2 refused          |
| [Shred the keys of a subject](../../docs/concepts/shred-the-keys-of-a-subject.md)                                     | An erasure calls shredStep                          | 4: 1 ok, 2 refused, 1 other |
| [Write and read the ledger file](../../docs/concepts/write-and-read-the-ledger-file.md)                               | A caller uses the ledger file                       | 9: 4 ok, 5 other            |
| [Start the session of a call](../../docs/concepts/start-the-session-of-a-call.md)                                     | A request reaches the session open                  | 6: 5 refused, 1 other       |
| [Build the scope of a backend or tenant](../../docs/concepts/build-the-scope-of-a-backend-or-tenant.md)               | A backend or tenant is resolved                     | 5: 4 refused, 1 other       |
| [Resolve the credentials of a call](../../docs/concepts/resolve-the-credentials-of-a-call.md)                         | A call's open resolves its principal                | 3: 2 refused, 1 other       |
| [Resolve the principal of an app call](../../docs/concepts/resolve-the-principal-of-an-app-call.md)                   | The request carries no operator token               | 8: 7 refused, 1 other       |
| [Check expiry and tenant entry](../../docs/concepts/check-expiry-and-tenant-entry.md)                                 | The open has resolved the principal                 | 7: 6 refused, 1 other       |
| [Choose the API version](../../docs/concepts/choose-the-api-version.md)                                               | A call opens its session                            | 5: 4 refused, 1 other       |
| [Admit and check an action call](../../docs/concepts/admit-and-check-an-action-call.md)                               | The call has an opened session                      | 7: 6 refused, 1 other       |
| [Apply the quotas and admission rules](../../docs/concepts/apply-the-quotas-and-admission-rules.md)                   | The invoker admits a call                           | 1: 1 other                  |
| [Charge the request rate and slot](../../docs/concepts/charge-the-request-rate-and-slot.md)                           | The invoker admits a call                           | 5: 4 refused, 1 other       |
| [Run the admission rules](../../docs/concepts/run-the-admission-rules.md)                                             | The rate and slot have passed                       | 4: 3 refused, 1 other       |
| [Check input and rights of a call](../../docs/concepts/check-input-and-rights-of-a-call.md)                           | A caller invokes an action                          | 7: 6 refused, 1 other       |
| [Run and answer an action call](../../docs/concepts/run-and-answer-an-action-call.md)                                 | An admitted call reaches execute                    | 7: 6 refused, 1 other       |
| [Start a command](../../docs/concepts/start-a-command.md)                                                             | A command call reaches the runner                   | 6: 4 refused, 2 other       |
| [Accept an asynchronous command](../../docs/concepts/accept-an-asynchronous-command.md)                               | Runner passes an async command on                   | 8: 2 ok, 5 refused, 1 other |
| [Take the receipt of a command](../../docs/concepts/take-the-receipt-of-a-command.md)                                 | A command call starts its run                       | 7: 1 ok, 5 refused, 1 other |
| [Load the target and decide](../../docs/concepts/load-the-target-and-decide.md)                                       | A command's unit opens                              | 5: 4 refused, 1 other       |
| [Write rows, events and reactions](../../docs/concepts/write-rows-events-and-reactions.md)                            | The execute stage runs a command                    | 8: 7 refused, 1 other       |
| [Shape and send the answer](../../docs/concepts/shape-and-send-the-answer.md)                                         | A call's output reaches shape                       | 6: 2 ok, 4 refused          |
| [Read a page with a generated query](../../docs/concepts/read-a-page-with-a-generated-query.md)                       | A caller invokes a generated query                  | 5: 4 refused, 1 other       |
| [Read rows by id with a generated get](../../docs/concepts/read-rows-by-id-with-a-generated-get.md)                   | A caller invokes a generated get                    | 6: 5 refused, 1 other       |
| [Anchor the scopes of a batch](../../docs/concepts/anchor-the-scopes-of-a-batch.md)                                   | A batch, a catch-up or a flush names scopes         | 7: 7 other                  |
| [Answer a flag request](../../docs/concepts/answer-a-flag-request.md)                                                 | A handler yields a flag request                     | 3: 1 refused, 2 other       |
| [Answer an id request](../../docs/concepts/answer-an-id-request.md)                                                   | A handler yields an id request                      | 2: 1 refused, 1 other       |
| [Build an effect value](../../docs/concepts/build-an-effect-value.md)                                                 | A decision calls an effect part                     | 3: 1 ok, 2 refused          |
| [Build the pokes view of a session](../../docs/concepts/build-the-pokes-view-of-a-session.md)                         | A pokes subscribe registers its view                | 4: 2 refused, 2 other       |
| [Cancel a timer](../../docs/concepts/cancel-a-timer.md)                                                               | A decision returns a cancelTimer effect             | 1: 1 other                  |
| [Charge the failure buckets](../../docs/concepts/charge-the-failure-buckets.md)                                       | A call has its outcome                              | 4: 4 other                  |
| [Check the answer of a principal resolver](../../docs/concepts/check-the-answer-of-a-principal-resolver.md)           | A resolver answers with a principal                 | 5: 4 refused, 1 other       |
| [Check the placement and API version of a create](../../docs/concepts/check-the-placement-and-version-of-a-create.md) | A create names a placement and an API version       | 4: 3 refused, 1 other       |
| [Close the compute pool](../../docs/concepts/close-the-compute-pool.md)                                               | The runtime stops the pool                          | 2: 2 other                  |
| [Count rows before one](../../docs/concepts/count-rows-before-one.md)                                                 | A position is counted                               | 3: 1 refused, 2 other       |
| [Create a backend in the runtime](../../docs/concepts/create-a-backend-in-the-runtime.md)                             | An operator or the runtime creates a backend        | 5: 2 ok, 2 refused, 1 other |
| [Create a tenant in the runtime](../../docs/concepts/create-a-tenant-in-the-runtime.md)                               | An operator or the runtime creates a tenant         | 7: 2 ok, 4 refused, 1 other |
| [Create a tenant row](../../docs/concepts/create-a-tenant-row.md)                                                     | createTenant is called                              | 3: 1 ok, 1 refused, 1 other |
| [Decide whether a change concerns a principal](../../docs/concepts/decide-whether-a-change-concerns-a-principal.md)   | A batch changes rows of a watched entity            | 5: 5 other                  |
| [Define a deployment](../../docs/concepts/define-a-deployment.md)                                                     | A deployment file calls defineDeployment            | 2: 1 ok, 1 refused          |
| [Discard a dead letter](../../docs/concepts/discard-a-dead-letter.md)                                                 | An operator calls core.discardJob                   | 6: 2 ok, 4 refused          |
| [Enqueue a command job](../../docs/concepts/enqueue-a-command-job.md)                                                 | A decision returns an enqueue effect                | 7: 6 refused, 1 other       |
| [Enqueue the hooks of a tenant](../../docs/concepts/enqueue-the-hooks-of-a-tenant.md)                                 | The runtime enqueues the hooks of a new tenant      | 3: 3 other                  |
| [Fetch from an executor](../../docs/concepts/fetch-from-an-executor.md)                                               | An executor calls egress.fetch                      | 8: 6 refused, 2 other       |
| [Find rows by a scan](../../docs/concepts/find-rows-by-a-scan.md)                                                     | A find gets a scan plan                             | 4: 2 refused, 2 other       |
| [Find the rows a subject owns](../../docs/concepts/find-the-rows-a-subject-owns.md)                                   | A walk over the rows of a subject                   | 3: 3 other                  |
| [Find the scopes behind their anchors](../../docs/concepts/find-the-scopes-behind-their-anchors.md)                   | A tool calls connectRewindCheck                     | 3: 2 ok, 1 other            |
| [Find the tenant of a request](../../docs/concepts/find-the-tenant-of-a-request.md)                                   | The open resolves the scope                         | 6: 4 refused, 2 other       |
| [Hold a connection slot](../../docs/concepts/hold-a-connection-slot.md)                                               | A stream or socket opens                            | 5: 2 refused, 3 other       |
| [Judge a pokes token](../../docs/concepts/judge-a-pokes-token.md)                                                     | A resume token meets a pokes view                   | 6: 2 refused, 4 other       |
| [Keep the concurrency leases](../../docs/concepts/keep-the-concurrency-leases.md)                                     | The lease keeper starts                             | 4: 4 other                  |
| [Keep the memberships of a fill](../../docs/concepts/keep-the-memberships-of-a-fill.md)                               | A fill returns memberships                          | 3: 2 refused, 1 other       |
| [List consumers](../../docs/concepts/list-consumers.md)                                                               | An operator calls core.consumerList                 | 3: 1 ok, 1 refused, 1 other |
| [List the deprecation notices of a call](../../docs/concepts/list-the-deprecation-notices-of-a-call.md)               | A transport asks for the notices of a call          | 4: 4 ok                     |
| [Locate the hook of a hook job](../../docs/concepts/locate-the-hook-of-a-hook-job.md)                                 | The invoker takes a call that comes from a hook job | 2: 1 refused, 1 other       |
| [Lock sealed rows](../../docs/concepts/lock-sealed-rows.md)                                                           | Rows are locked through the sealing store           | 4: 2 refused, 2 other       |
| [Open a process state](../../docs/concepts/open-a-process-state.md)                                                   | A cached state is read                              | 3: 3 other                  |
| [Open a process subject](../../docs/concepts/open-a-process-subject.md)                                               | A process job is read                               | 3: 3 other                  |
| [Open the resolver kit](../../docs/concepts/open-the-resolver-kit.md)                                                 | The open needs a resolver kit                       | 2: 2 other                  |
| [Perform the effects of a decision](../../docs/concepts/perform-the-effects-of-a-decision.md)                         | A decision wrote its events                         | 1: 1 other                  |
| [Perform the effects of a resolver](../../docs/concepts/perform-the-effects-of-a-resolver.md)                         | The open has a principal and effects                | 6: 4 refused, 2 other       |
| [Reach an erasure](../../docs/concepts/reach-an-erasure.md)                                                           | An erasure reaches its reach step                   | 6: 2 refused, 4 other       |
| [Read and write the API version ledger file](../../docs/concepts/read-and-write-the-api-version-ledger-file.md)       | A tool reads or writes ledger.json                  | 6: 2 ok, 4 refused          |
| [Read the candidates of a scan](../../docs/concepts/read-the-candidates-of-a-scan.md)                                 | A scan reads its candidates                         | 2: 1 refused, 1 other       |
| [Read the changes of a query](../../docs/concepts/read-the-changes-of-a-query.md)                                     | A caller invokes a generated queryChanges           | 6: 3 ok, 3 refused          |
| [Read the changes of an entity](../../docs/concepts/read-the-changes-of-an-entity.md)                                 | A caller invokes a generated changes                | 6: 3 ok, 3 refused          |
| [Read the history of a row](../../docs/concepts/read-the-history-of-a-row.md)                                         | A caller invokes a generated history                | 4: 1 ok, 3 refused          |
| [Receive a clock value](../../docs/concepts/receive-a-clock-value.md)                                                 | A write reads the last clock value                  | 3: 3 other                  |
| [Record an external effect](../../docs/concepts/record-an-external-effect.md)                                         | A decision returns an external effect               | 8: 6 refused, 2 other       |
| [Refresh the head entry of the ledger](../../docs/concepts/refresh-the-head-entry-of-the-ledger.md)                   | A tool calls refreshHeadEntry                       | 3: 2 ok, 1 refused          |
| [Replay a dead letter](../../docs/concepts/replay-a-dead-letter.md)                                                   | An operator calls core.replayJob                    | 6: 2 ok, 4 refused          |
| [Request an erasure from an effect](../../docs/concepts/request-an-erasure-from-an-effect.md)                         | A decision returns an eraseOwnSubject effect        | 7: 6 refused, 1 other       |
| [Rerun the hooks of a tenant](../../docs/concepts/rerun-the-hooks-of-a-tenant.md)                                     | An operator reruns the hooks of a tenant            | 3: 1 refused, 2 other       |
| [Resolve an operator token](../../docs/concepts/resolve-an-operator-token.md)                                         | An operator host gets a token                       | 6: 4 refused, 2 other       |
| [Resume a queue](../../docs/concepts/resume-a-queue.md)                                                               | An operator calls core.resumeQueue                  | 5: 2 ok, 3 refused          |
| [Retire an API version](../../docs/concepts/retire-an-api-version.md)                                                 | An operator calls core.retireApiVersion             | 7: 1 ok, 5 refused, 1 other |
| [Reveal a secret in an executor](../../docs/concepts/reveal-a-secret-in-an-executor.md)                               | An executor calls secrets.reveal                    | 6: 4 refused, 2 other       |
| [Run a job in the compute pool](../../docs/concepts/run-a-job-in-the-compute-pool.md)                                 | A caller asks for a hash or verify                  | 5: 3 refused, 2 other       |
| [Run the hooks of a backend or tenant](../../docs/concepts/run-the-hooks-of-a-backend-or-tenant.md)                   | The runtime runs the hooks of one kind              | 4: 4 other                  |
| [Run the principal enrichers](../../docs/concepts/run-the-principal-enrichers.md)                                     | The open has a resolved principal                   | 4: 1 refused, 3 other       |
| [Run the principal resolvers](../../docs/concepts/run-the-principal-resolvers.md)                                     | The open runs the resolvers                         | 8: 3 refused, 5 other       |
| [Scrub receipt fingerprints](../../docs/concepts/scrub-receipt-fingerprints.md)                                       | An erasure scrubs kept receipts                     | 3: 3 other                  |
| [Scrub the flag principals](../../docs/concepts/scrub-the-flag-principals.md)                                         | An erasure scrubs the flag rules                    | 3: 3 other                  |
| [Seal a process event](../../docs/concepts/seal-a-process-event.md)                                                   | An event is appended to a process stream            | 4: 2 refused, 2 other       |
| [Seal a process state](../../docs/concepts/seal-a-process-state.md)                                                   | A process state is cached                           | 2: 2 other                  |
| [Seal a process subject](../../docs/concepts/seal-a-process-subject.md)                                               | A process job is stored                             | 2: 2 other                  |
| [Seal stream records](../../docs/concepts/seal-stream-records.md)                                                     | Records are appended to a stream                    | 5: 3 refused, 2 other       |
| [Search sealed rows](../../docs/concepts/search-sealed-rows.md)                                                       | A search runs through the sealing store             | 3: 1 refused, 2 other       |
| [Set a timer](../../docs/concepts/set-a-timer.md)                                                                     | A decision returns a setTimer effect                | 7: 6 refused, 1 other       |
| [Settle an external effect](../../docs/concepts/settle-an-external-effect.md)                                         | A decision returns a settle effect                  | 6: 5 refused, 1 other       |
| [Spend a credential](../../docs/concepts/spend-a-credential.md)                                                       | The open has a redemption                           | 6: 4 refused, 2 other       |
| [Start a hybrid clock](../../docs/concepts/start-a-hybrid-clock.md)                                                   | A process makes its clock                           | 3: 3 other                  |
| [Start and stop the anchoring](../../docs/concepts/start-and-stop-the-anchoring.md)                                   | The runtime starts the anchoring                    | 4: 4 other                  |
| [Take a concurrency lease](../../docs/concepts/take-a-concurrency-lease.md)                                           | A call asks for a slot                              | 5: 2 refused, 3 other       |
| [Tick the hybrid clock](../../docs/concepts/tick-the-hybrid-clock.md)                                                 | A write asks for a reading                          | 2: 2 other                  |
| [Unpark a stream](../../docs/concepts/unpark-a-stream.md)                                                             | An operator calls core.unparkStream                 | 7: 2 ok, 4 refused, 1 other |
| [Verify the chain against its anchors](../../docs/concepts/verify-the-chain-against-its-anchors.md)                   | A tool calls verifyAnchors                          | 6: 5 ok, 1 other            |
| [Write the deprecation and sunset headers](../../docs/concepts/write-the-deprecation-and-sunset-headers.md)           | A transport or the CLI handles a declared date      | 5: 5 ok                     |

<!-- src: packages/core/src/api-versions/diff-surfaces.ts:230-256, packages/core/src/invoker/create-invoker.ts:202-265, packages/core/src/runtime/start-runtime.ts:56-62, packages/core/src/runtime/answer-job-commands.ts:18-74, packages/core/src/runtime/answer-consumer-list.ts:11-54, packages/core/src/runtime/answer-consumer-commands.ts:13-46 -->

<!-- table:end -->

The [map of every flow of keelwerk](../../docs/flows/README.md) shows how they hand over to each other. Each page above is a concept page of this package; the stages every action call passes are in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Error codes

<!-- table:declared-errors module=core (written by pnpm docs:tables) -->

| Code                                | Kind              | HTTP | Message                                                                             |
| ----------------------------------- | ----------------- | ---- | ----------------------------------------------------------------------------------- |
| `core.api_version_invalid`          | `validation`      | 400  | The API version is not a date of the form YYYY-MM-DD.                               |
| `core.api_version_retired`          | `not_found`       | 410  | The API version is no longer served.                                                |
| `core.api_version_unknown`          | `validation`      | 400  | The API version is not a version of this app.                                       |
| `core.capability_unplaceable`       | `unsupported`     | 422  | No placement offers the required capability.                                        |
| `core.command_id_reserved`          | `validation`      | 422  | The command id is in the form the kernel reserves for its own commands.             |
| `core.command_in_progress`          | `conflict`        | 409  | The command is still running.                                                       |
| `core.concurrency_limited`          | `rate_limited`    | 429  | Too many invocations, subscriptions or connections are open.                        |
| `core.conflict`                     | `conflict`        | 409  | The request conflicts with the current state.                                       |
| `core.csrf`                         | `forbidden`       | 403  | The request failed the cross-site request check.                                    |
| `core.cursor_mismatch`              | `validation`      | 422  | The cursor does not belong to this sort order and filter.                           |
| `core.depth_bound`                  | `internal`        | 500  | A chain of asynchronous reactions reached its depth bound.                          |
| `core.effect_deadline`              | `unavailable`     | 503  | The external effect failed at its deadline.                                         |
| `core.effect_in_unit`               | `internal`        | 500  | An inline effect was requested inside the unit.                                     |
| `core.effect_outcome_unknown`       | `unavailable`     | 503  | The effect was abandoned and its destination may have acted.                        |
| `core.effect_output_too_large`      | `unsupported`     | 422  | The effect output is larger than 64 KiB.                                            |
| `core.feature_disabled`             | `forbidden`       | 403  | The feature is not enabled for the caller.                                          |
| `core.feature_suspended`            | `unavailable`     | 503  | The feature is suspended.                                                           |
| `core.forbidden`                    | `forbidden`       | 403  | The caller is not allowed to do this.                                               |
| `core.history_compacted`            | `not_found`       | 404  | The history before this point was compacted.                                        |
| `core.idempotency_mismatch`         | `conflict`        | 422  | The command id was used with a different request.                                   |
| `core.internal`                     | `internal`        | 500  | An internal error occurred.                                                         |
| `core.job_discarded`                | `unavailable`     | 503  | An operator discarded the job.                                                      |
| `core.job_lease_lost`               | `unavailable`     | 503  | The job lease was lost.                                                             |
| `core.key_destroyed`                | `not_found`       | 404  | The key this value was sealed under is destroyed.                                   |
| `core.live_unavailable`             | `unavailable`     | 503  | Live updates are not available.                                                     |
| `core.malformed_request`            | `validation`      | 400  | The request could not be parsed.                                                    |
| `core.not_found`                    | `not_found`       | 404  | The target does not exist.                                                          |
| `core.not_implemented`              | `not_implemented` | 501  | This module or action is not part of this app.                                      |
| `core.payload_too_large`            | `validation`      | 413  | The request body is too large.                                                      |
| `core.personal_needle_short`        | `unsupported`     | 422  | The search text is too short for the personal field.                                |
| `core.personal_operator`            | `unsupported`     | 422  | The personal field does not support this operator.                                  |
| `core.process_instance_key_invalid` | `validation`      | 422  | The instance key of a process that holds personal data is not a data subject id.    |
| `core.protocol_retired`             | `not_found`       | 410  | The protocol major is no longer served.                                             |
| `core.queue_full`                   | `rate_limited`    | 429  | The queue is full.                                                                  |
| `core.quota_exceeded`               | `rate_limited`    | 429  | The quota is exhausted.                                                             |
| `core.rate_limited`                 | `rate_limited`    | 429  | Too many requests.                                                                  |
| `core.reaction_depth`               | `internal`        | 500  | Inline reactions are nested too deeply.                                             |
| `core.reaction_key_invalid`         | `validation`      | 422  | The key of a reaction was empty or failed for the event.                            |
| `core.reference_missing`            | `conflict`        | 409  | The row refers to a target that does not exist.                                     |
| `core.replay_key_destroyed`         | `unsupported`     | 422  | A key the decision used was destroyed, so it cannot be re-decided.                  |
| `core.replay_outside_horizon`       | `unsupported`     | 422  | The decision is older than the feed horizon, so its state reads cannot be answered. |
| `core.request_not_allowed`          | `internal`        | 500  | The request is not allowed or not answered by this release.                         |
| `core.rollout_in_progress`          | `unavailable`     | 503  | A rollout is in progress and this process does not know the request.                |
| `core.rollout_not_finalized`        | `conflict`        | 409  | The rollout is not finalized.                                                       |
| `core.row_outside_plan`             | `internal`        | 500  | A row fell outside the plan of its read.                                            |
| `core.scan_limit`                   | `unsupported`     | 422  | The bounded scan reached its limit.                                                 |
| `core.state_mismatch`               | `conflict`        | 412  | The collection changed since the expected state.                                    |
| `core.tenant_not_entered`           | `forbidden`       | 403  | The operator has not entered this tenant.                                           |
| `core.ticket_invalid`               | `unauthenticated` | 401  | The stream ticket is not valid.                                                     |
| `core.timeout`                      | `unavailable`     | 503  | The command exceeded its timeout and was rolled back.                               |
| `core.token_scope_mismatch`         | `validation`      | 422  | The token belongs to another scope.                                                 |
| `core.unauthenticated`              | `unauthenticated` | 401  | A principal is required.                                                            |
| `core.unavailable`                  | `unavailable`     | 503  | The service is unavailable.                                                         |
| `core.unsupported`                  | `unsupported`     | 422  | The plan is not supported.                                                          |
| `core.validation`                   | `validation`      | 422  | The input does not match its schema.                                                |
| `core.version_change_failed`        | `internal`        | 500  | A version transform failed.                                                         |
| `core.version_mismatch`             | `conflict`        | 412  | The row changed since it was read.                                                  |

<!-- src: packages/core/src/errors/core-error-codes.ts:5-177, packages/core/src/http/status-of-error.ts:1-50 -->

<!-- table:end -->

<!-- table:error-codes package=core (written by pnpm docs:tables) -->

| Code                           | HTTP | When                                                                                                                                                    | Flows                                                                                                                                                                                                                                                                                                                                                                                                          |
| ------------------------------ | ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `core.api_version_invalid`     | 400  | The entry's version is not after the newest entry's version.                                                                                            | [Check and append the API version ledger](../../docs/concepts/check-and-append-the-api-version-ledger.md)                                                                                                                                                                                                                                                                                                      |
| `core.command_in_progress`     | 409  | The row is still `requested`, the begin unit conflicts, or a run admitted on a receipt finds none.                                                      | [Perform an effect in prepare](../../docs/concepts/perform-an-effect-in-prepare.md)                                                                                                                                                                                                                                                                                                                            |
| `core.conflict`                | 409  | A backend with the same `name` exists; A value key is gone, or a text or envelope was sealed for another command, job or member.                        | [Create a backend](../../docs/concepts/create-a-backend.md), [Change the configuration of a tenant](../../docs/concepts/change-the-configuration-of-a-tenant.md), [Open sealed output and input](../../docs/concepts/open-sealed-output-and-input.md)                                                                                                                                                          |
| `core.depth_bound`             | 500  | A reaction job is deeper than `maxDepth`; the job is kept as a dead letter.                                                                             | [Enqueue reaction jobs](../events/docs/flows/enqueue-reaction-jobs.md), [Bury a job](../data/docs/flows/bury-a-job.md)                                                                                                                                                                                                                                                                                         |
| `core.effect_in_unit`          | 500  | `decide` asks to perform an effect while the unit is open.                                                                                              | [Seal and open write-path data](../../docs/concepts/seal-and-open-write-path-data.md)                                                                                                                                                                                                                                                                                                                          |
| `core.effect_output_too_large` | 422  | The sealed output is over 65536 bytes of canonical JSON.                                                                                                | [Seal the output of an effect](../../docs/concepts/seal-the-output-of-an-effect.md)                                                                                                                                                                                                                                                                                                                            |
| `core.feature_disabled`        | 403  | A flag gate at the authorize stage is closed for the command; The flag of any other gate does not read `true`, or the call.                             | [Authorize an invoke effect](../../docs/concepts/authorize-an-invoke-effect.md), [Refuse at a closed gate](../../docs/concepts/refuse-at-a-closed-gate.md)                                                                                                                                                                                                                                                     |
| `core.feature_suspended`       | 503  | A flag gate at the admit stage is closed for the command; The flag of a kill switch gate does not read `true`, or the.                                  | [Authorize an invoke effect](../../docs/concepts/authorize-an-invoke-effect.md), [Refuse at a closed gate](../../docs/concepts/refuse-at-a-closed-gate.md)                                                                                                                                                                                                                                                     |
| `core.forbidden`               | 403  | The gate refuses any other caller: a refused kind or scope, a deny, or no allow; The principal is the service principal of the command's.               | [Decide with authorization rules](../../docs/concepts/decide-with-authorization-rules.md), [Authorize an invoke effect](../../docs/concepts/authorize-an-invoke-effect.md), [Seal effect input and output](../../docs/concepts/seal-effect-input-and-output.md), [Seal the input of a job](../../docs/concepts/seal-the-input-of-a-job.md) and 13 more pages                                                   |
| `core.idempotency_mismatch`    | 422  | The row is of another effect type, command id, principal or input, or a finished receipt of the command id exists for a new effect.                     | [Change the configuration of a tenant](../../docs/concepts/change-the-configuration-of-a-tenant.md), [Perform an effect in prepare](../../docs/concepts/perform-an-effect-in-prepare.md)                                                                                                                                                                                                                       |
| `core.internal`                | 500  | Two rules of modules or parts share an id; `policies.disable` names no rule, or `policies.replace` names a module with no rule.                         | [Normalize and override authorization rules](../../docs/concepts/normalize-and-override-authorization-rules.md), [Decide with authorization rules](../../docs/concepts/decide-with-authorization-rules.md), [Admit a call against quotas](../../docs/concepts/admit-a-call-against-quotas.md), [Read a limit from the quota cache](../../docs/concepts/read-a-limit-from-the-quota-cache.md) and 37 more pages |
| `core.job_discarded`           | 503  | An operator discarded the job and its accepted receipt fails with this code.                                                                            | [Discard a dead letter](../../docs/concepts/discard-a-dead-letter.md)                                                                                                                                                                                                                                                                                                                                          |
| `core.job_lease_lost`          | 503  | No live lease remains for the job's attempt; The job outcome cannot be judged because the lease is lost.                                                | [Open the input of an effect attempt](../../docs/concepts/open-the-input-of-an-effect-attempt.md), [End an effect attempt](../../docs/concepts/end-an-effect-attempt.md), [Settle after a failed end](../../docs/concepts/settle-after-a-failed-end.md), [Turn an error into a job outcome](../../docs/concepts/turn-an-error-into-a-job-outcome.md)                                                           |
| `core.key_destroyed`           | 404  | The data key of a personal member's subject is destroyed.                                                                                               | [Open sealed output and input](../../docs/concepts/open-sealed-output-and-input.md)                                                                                                                                                                                                                                                                                                                            |
| `core.live_unavailable`        | 503  | The app has no live hub.                                                                                                                                | [Set up a subscribe](../../docs/concepts/set-up-a-subscribe.md)                                                                                                                                                                                                                                                                                                                                                |
| `core.malformed_request`       | 400  | A `filter` of a generated `query`, `queryChanges` or `watch` has more than 32 levels or more than 10 000 members; The token does not have.              | [Handle an HTTP exchange](../../docs/concepts/handle-an-http-exchange.md), [Check the resume token of a live view](../../docs/concepts/check-the-resume-token-of-a-live-view.md)                                                                                                                                                                                                                               |
| `core.not_found`               | 404  | No event was recorded for the command id; The recorded action is missing from the app or is not a command.                                              | [Redecide after a definition change](../../docs/concepts/redecide-after-a-definition-change.md), [Explain a command and its effects](../../docs/concepts/explain-a-command-and-its-effects.md), [Start an erasure](../../docs/concepts/start-an-erasure.md), [Answer a client flag document](../../docs/concepts/answer-a-client-flag-document.md) and 4 more pages                                            |
| `core.not_implemented`         | 501  | A personal field declares `keys` as `subject`; The action's generated kind has no read, or the entity is not in the registry.                           | [Seal the personal values of a row](../../docs/concepts/seal-the-personal-values-of-a-row.md), [Read rows with a generated action](../../docs/concepts/read-rows-with-a-generated-action.md), [Keep a live connection](../../docs/concepts/keep-a-live-connection.md), [Run a command](../../docs/concepts/run-a-command.md) and 1 more pages                                                                  |
| `core.payload_too_large`       | 413  | The `content-length` header is a finite number above `maxBodyBytes`; The streamed body passes `maxBodyBytes`.                                           | [Handle an HTTP exchange](../../docs/concepts/handle-an-http-exchange.md)                                                                                                                                                                                                                                                                                                                                      |
| `core.personal_needle_short`   | 422  | The normalised operand has fewer code points than `params.prefix.min`; The normalised prefix of `startsWith` is shorter than the field's minimum.       | [Plan a prefix comparison](../../docs/concepts/plan-a-prefix-comparison.md), [Check a live filter](../../docs/concepts/check-a-live-filter.md)                                                                                                                                                                                                                                                                 |
| `core.personal_operator`       | 422  | A rule compares a personal field in a way its declared capabilities cannot answer exactly; A personal field is compared with another operator, such as. | [Decide with authorization rules](../../docs/concepts/decide-with-authorization-rules.md), [Plan the encryption of personal data](../../docs/concepts/plan-the-encryption-of-personal-data.md), [Plan a prefix comparison](../../docs/concepts/plan-a-prefix-comparison.md), [Plan an equality comparison](../../docs/concepts/plan-an-equality-comparison.md) and 1 more pages                                |
| `core.quota_exceeded`          | 429  | A counter is above its limit and the id has no receipt and no effect record.                                                                            | [Admit a call against quotas](../../docs/concepts/admit-a-call-against-quotas.md)                                                                                                                                                                                                                                                                                                                              |
| `core.rate_limited`            | 429  | A bucket's capacity is below 1, or its capacity or refill rate is not finite or not above 0; A dry run, and a bucket's.                                 | [Cache and hold quota tokens](../../docs/concepts/cache-and-hold-quota-tokens.md)                                                                                                                                                                                                                                                                                                                              |
| `core.reaction_depth`          | 500  | The decision already sits 8 levels deep in a chain of reactions and invoked commands; A matching reaction would run at level 9 or deeper.               | [Run an invoke effect](../../docs/concepts/run-an-invoke-effect.md), [Run a reaction chain](../../docs/concepts/run-a-reaction-chain.md), [Replay the inline reactions of a command](../../docs/concepts/replay-the-inline-reactions-of-a-command.md)                                                                                                                                                          |
| `core.request_not_allowed`     | 500  | The effect has an error map and the command is queued, or the map names an error the command or the caller does not declare.                            | [Run an invoke effect](../../docs/concepts/run-an-invoke-effect.md), [Check an invoke effect](../../docs/concepts/check-an-invoke-effect.md), [Seal effect input and output](../../docs/concepts/seal-effect-input-and-output.md), [Seal the input of a job](../../docs/concepts/seal-the-input-of-a-job.md) and 14 more pages                                                                                 |
| `core.scan_limit`              | 422  | The scan bound cut the page, more rows follow and the scan is not `partial`.                                                                            | [Answer a query load](../../docs/concepts/answer-a-query-load.md)                                                                                                                                                                                                                                                                                                                                              |
| `core.token_scope_mismatch`    | 422  | The scope part of the token is not the scope of the session.                                                                                            | [Check the resume token of a live view](../../docs/concepts/check-the-resume-token-of-a-live-view.md)                                                                                                                                                                                                                                                                                                          |
| `core.unauthenticated`         | 401  | The caller is anonymous and the action is not public, and the gate refuses; The rules deny, the principal is anonymous and the action is.               | [Decide with authorization rules](../../docs/concepts/decide-with-authorization-rules.md), [Authorize an invoke effect](../../docs/concepts/authorize-an-invoke-effect.md)                                                                                                                                                                                                                                     |
| `core.unavailable`             | 503  | The tenant is still held after the read, or the read failed; A placement is single-process and another process that is not stopped has a.               | [Hold and restore a backend](../../docs/concepts/hold-and-restore-a-backend.md), [Register placements and processes](../../docs/concepts/register-placements-and-processes.md), [Admit an erasure request](../../docs/concepts/admit-an-erasure-request.md), [Check the holds on an erasure](../../docs/concepts/check-the-holds-on-an-erasure.md) and 6 more pages                                            |
| `core.unsupported`             | 422  | The unit of the control adapter carries no retention run store; The located action is not a subscription.                                               | [Record a retention run](../../docs/concepts/record-a-retention-run.md), [Set up a subscribe](../../docs/concepts/set-up-a-subscribe.md), [Build the live view of a plan](../../docs/concepts/build-the-live-view-of-a-plan.md), [Compute the work role](../../docs/concepts/compute-the-work-role.md) and 5 more pages                                                                                        |
| `core.validation`              | 422  | `config` names a module that the app does not select and that is not `core`; The named module declares no config shape.                                 | [Check the configuration of a backend](../../docs/concepts/check-the-configuration-of-a-backend.md), [Check the values of a configuration](../../docs/concepts/check-the-values-of-a-configuration.md), [Run a control command](../../docs/concepts/run-a-control-command.md), [Register placements and processes](../../docs/concepts/register-placements-and-processes.md) and 24 more pages                 |
| `core.version_change_failed`   | 500  | An input transform throws or returns something that is not an object; The translated input does not fit the head schema.                                | [Translate a call across versions](../../docs/concepts/translate-a-call-across-versions.md)                                                                                                                                                                                                                                                                                                                    |
| `core.version_mismatch`        | 412  | A draft built from a row finds another version, or one command creates the same row twice.                                                              | [Check and stage written items](../../docs/concepts/check-and-stage-written-items.md)                                                                                                                                                                                                                                                                                                                          |

<!-- src: packages/core/src/errors/core-error-codes.ts:5-177, packages/events/src/dispatcher/enqueue-reaction-jobs.ts:136-148, packages/core/src/worker/discarded-job-wire-error.ts:7-13 -->

<!-- table:end -->

The endings every call shares, such as `core.rate_limited` and `core.unavailable`, are listed in [Life of an action call](../../docs/concepts/life-of-an-action-call.md).

## Settings and limits

### Settings

<!-- table:settings module=core (written by pnpm docs:tables) -->

| Setting       | Type                     | Range                                             | Default                                                        | What it sets                                                                                     |
| ------------- | ------------------------ | ------------------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `role`        | `serve`, `work` or `all` | one of the three                                  | none, required                                                 | Which roles the process takes: serving calls, working jobs, or both.                             |
| `listen`      | boolean                  | `true` or `false`                                 | none, required                                                 | Whether the process opens its listeners; `false` connects and migrates only.                     |
| `apps`        | list of strings          | app ids of the deployment                         | every app of the deployment                                    | The apps this process serves.                                                                    |
| `logger`      | logger                   | any logger                                        | the core's no-op logger                                        | Receives the runtime's log lines.                                                                |
| `environment` | string                   | `development`, `test` or `production`             | by `env.NODE_ENV`, else `production`                           | Development plans the schema difference at migrate; production verifies it and refuses on drift. |
| `env`         | record of strings        | any                                               | empty                                                          | The process environment that `env()` references, the secret provider and `NODE_ENV` read.        |
| `clock`       | clock                    | any clock                                         | the system clock                                               | The time source of the runtime.                                                                  |
| `timers`      | live timers              | any                                               | timers on the runtime's clock                                  | The waits of live carriers, the usage flusher and the runtime services.                          |
| `signal`      | abort signal             | any                                               | none                                                           | Ends a start that waits for an unreachable database with `core.unavailable`.                     |
| `work`        | work options             | `slots`, `capabilities`, `drainSeconds`, `egress` | slots `4` for every queue, no capabilities, `60` seconds drain | What a process with the work role works.                                                         |

<!-- src: packages/core/src/runtime/runtime-options.ts:1-50, packages/core/src/runtime/work-options.ts:1-15, packages/core/src/authorization/row-environment.ts:2, packages/core/src/runtime/process-role.ts:1 -->

<!-- table:end -->

You pass these values in the options object, the second argument of `startRuntime`; the first argument is the deployment definition.

<!-- src: packages/core/src/runtime/start-runtime.ts:56-62 -->

### Fixed limits

| Limit                                        | Value                                                                                                                                                                                                                           | Applies to                           |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------ |
| Depth of invoke effects and inline reactions | `8` levels, shared                                                                                                                                                                                                              | `maxReactionDepth`                   |
| Events before a process caches its state     | `32`                                                                                                                                                                                                                            | the state of a process               |
| Interval of the API usage write              | `60` seconds                                                                                                                                                                                                                    | `core.apiUsage` counts               |
| Rows of one `core.apiUsage` answer           | `1000`                                                                                                                                                                                                                          | `core.apiUsage`                      |
| Lanes of one `core.jobLanes` answer          | `20` by default, at most `1000`                                                                                                                                                                                                 | `core.jobLanes`                      |
| Jobs of one `core.jobList` answer            | `100` by default, at most `1000`                                                                                                                                                                                                | `core.jobList`                       |
| Rows of one `core.consumerList` answer       | `1000` lease rows and `1000` parked streams                                                                                                                                                                                     | `core.consumerList`                  |
| Process heartbeat                            | `10` seconds                                                                                                                                                                                                                    | `core.process`                       |
| Token hold in a process                      | `1000` ms by default                                                                                                                                                                                                            | quota buckets                        |
| Operator token lifetime                      | `1` minute to `30` days; `12` hours by default                                                                                                                                                                                  | `core.operatorToken.issue`           |
| Quota defaults per tenant                    | rows `10000000`, event bytes `10GiB`, requests `6000/1m`, per principal `1200/1m`, commands `3000/1m`, queries `6000/1m`, subscribes `600/1m`, concurrent invocations `100`, live subscriptions `1000`, live connections `1000` | the ten quota dimensions of the core |

<!-- src: packages/core/src/reactions/max-reaction-depth.ts:2, packages/core/src/reactions/fold-process-state.ts:18, packages/core/src/runtime/flush-usage.ts:6, packages/core/src/runtime/answer-api-usage.ts:5, packages/core/src/control/heartbeat-every-ms.ts:2, packages/core/src/quotas/create-process-allowance.ts:6, packages/core/src/core-module/actions/operator-token/issue.ts:7-8, packages/core/src/core-module/core-quotas.ts:5-16, packages/core/src/runtime/answer-job-queries.ts:21-22, packages/core/src/core-module/actions/job-lanes.ts:20, packages/core/src/core-module/actions/job-list.ts:22 -->

## Related packages

<!-- table:related package=core (written by pnpm docs:tables) -->

| Package                                             | Relation | What it adds here                    |
| --------------------------------------------------- | -------- | ------------------------------------ |
| [Data](../data/README.md)                           | used by  | Depends on this package at run time. |
| [PostgreSQL adapter](../adapter-postgres/README.md) | used by  | Depends on this package at run time. |
| [Events](../events/README.md)                       | used by  | Depends on this package at run time. |
| [Live](../live/README.md)                           | used by  | Depends on this package at run time. |
| [Client](../client/README.md)                       | used by  | Depends on this package at run time. |
| [CLI](../cli/README.md)                             | used by  | Depends on this package at run time. |
| [Testing](../testing/README.md)                     | used by  | Depends on this package at run time. |
| [HTTP transport](../transport-http/README.md)       | used by  | Depends on this package at run time. |
| [REST transport](../transport-rest/README.md)       | used by  | Depends on this package at run time. |
| [GraphQL transport](../transport-graphql/README.md) | used by  | Depends on this package at run time. |
| [tRPC transport](../transport-trpc/README.md)       | used by  | Depends on this package at run time. |
| [oRPC transport](../transport-orpc/README.md)       | used by  | Depends on this package at run time. |
| [Accounts module](../module-accounts/README.md)     | used by  | Depends on this package at run time. |
| [Auth module](../module-auth/README.md)             | used by  | Depends on this package at run time. |
| [API keys module](../module-api-keys/README.md)     | used by  | Depends on this package at run time. |
| [Members module](../module-members/README.md)       | used by  | Depends on this package at run time. |
| [Audit module](../module-audit/README.md)           | used by  | Depends on this package at run time. |

<!-- src: packages/data/package.json:47, packages/module-accounts/package.json:29, packages/module-members/package.json:30 -->

<!-- table:end -->
