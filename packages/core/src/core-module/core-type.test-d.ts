import { describe, expectTypeOf, test } from 'vitest';
import type { derivedCoreBase } from '../../test/derived-core-base.ts';
import { defineApp } from '../dsl/define-app.ts';
import { defineModule } from '../dsl/define-module.ts';
import type { Id } from '../ids/id.ts';
import type { ActionRef } from '../model/action-ref.ts';
import type { AnyModule } from '../model/any-module.ts';
import type { AnyModuleBase } from '../model/any-module-base.ts';
import type { Insert } from '../model/insert.ts';
import type { Row } from '../model/row.ts';
import { apiUsage } from './actions/api-usage.ts';
import { create as createBackend } from './actions/backend/create.ts';
import { capabilities } from './actions/capabilities.ts';
import { composition } from './actions/composition.ts';
import { consumerList } from './actions/consumer-list.ts';
import { discardJob } from './actions/discard-job.ts';
import { effectStatus } from './actions/effect-status.ts';
import { effectStatusWatch } from './actions/effect-status-watch.ts';
import { eraseSubject } from './actions/erase-subject.ts';
import { evaluate as evaluateFlag } from './actions/flag/evaluate.ts';
import { restoreRules } from './actions/flag/restore-rules.ts';
import { set as setFlag } from './actions/flag/set.ts';
import { introspect } from './actions/introspect.ts';
import { jobExplanation } from './actions/job-explanation.ts';
import { jobLanes } from './actions/job-lanes.ts';
import { jobList } from './actions/job-list.ts';
import { jobStats } from './actions/job-stats.ts';
import { me } from './actions/me.ts';
import { issue } from './actions/operator-token/issue.ts';
import { revoke } from './actions/operator-token/revoke.ts';
import { pauseQueue } from './actions/pause-queue.ts';
import { set as setQuota } from './actions/quota/set.ts';
import { replayJob } from './actions/replay-job.ts';
import { resumeQueue } from './actions/resume-queue.ts';
import { retireApiVersion } from './actions/retire-api-version.ts';
import { create as createTenant } from './actions/tenant/create.ts';
import { enter } from './actions/tenant/enter.ts';
import { setApiVersion } from './actions/tenant/set-api-version.ts';
import { unparkStream } from './actions/unpark-stream.ts';
import { coreBase } from './base.ts';
import type { CoreBase } from './core-base-type.ts';
import type { Core } from './core-type.ts';
import { core } from './module.ts';
import { operators as apiUsageOperators } from './policies/api-usage/operators.ts';
import { operators as backendOperators } from './policies/backend/operators.ts';
import { submitter } from './policies/command-receipt/submitter.ts';
import { operators as compositionOperators } from './policies/composition/operators.ts';
import { operators as consumerListOperators } from './policies/consumer-list/operators.ts';
import { operators as discardJobOperators } from './policies/discard-job/operators.ts';
import { operators as domainOperators } from './policies/domain/operators.ts';
import { signedIn as effectStatusSignedIn } from './policies/effect-status/signed-in.ts';
import { signedIn as effectStatusWatchSignedIn } from './policies/effect-status-watch/signed-in.ts';
import { operators as subjectOperators } from './policies/erase-subject/operators.ts';
import { operators as flagOperators } from './policies/flag/operators.ts';
import { signedIn as introspectSignedIn } from './policies/introspect/signed-in.ts';
import { operators as jobExplanationOperators } from './policies/job-explanation/operators.ts';
import { operators as jobLanesOperators } from './policies/job-lanes/operators.ts';
import { operators as jobListOperators } from './policies/job-list/operators.ts';
import { operators as jobStatsOperators } from './policies/job-stats/operators.ts';
import { operators as operatorTokenOperators } from './policies/operator-token/operators.ts';
import { operators as pauseQueueOperators } from './policies/pause-queue/operators.ts';
import { operators as quotaOperators } from './policies/quota/operators.ts';
import { operators as replayJobOperators } from './policies/replay-job/operators.ts';
import { operators as resumeQueueOperators } from './policies/resume-queue/operators.ts';
import { operators as retireOperators } from './policies/retire-api-version/operators.ts';
import { operators as tenantOperators } from './policies/tenant/operators.ts';
import { operators as unparkStreamOperators } from './policies/unpark-stream/operators.ts';
import { syncDomains } from './reactions/sync-domains.ts';
import { syncDomainsOnChange } from './reactions/sync-domains-on-change.ts';

// What `defineModule` derives from the same base and the same parts.
const derivedCore = defineModule(coreBase, {
  actions: {
    introspect,
    composition,
    me,
    capabilities,
    apiUsage,
    jobStats,
    jobLanes,
    jobList,
    jobExplanation,
    replayJob,
    discardJob,
    retireApiVersion,
    pauseQueue,
    resumeQueue,
    consumerList,
    unparkStream,
    effectStatus,
    effectStatusWatch,
    eraseSubject,
  },
  entityActions: {
    backend: { create: createBackend },
    tenant: { create: createTenant, enter, setApiVersion },
    operatorToken: { issue, revoke },
    flag: { set: setFlag, restoreRules, evaluate: evaluateFlag },
    quota: { set: setQuota },
  },
  policies: {
    introspect: { signedIn: introspectSignedIn },
    composition: { operators: compositionOperators },
    apiUsage: { operators: apiUsageOperators },
    jobStats: { operators: jobStatsOperators },
    jobLanes: { operators: jobLanesOperators },
    jobList: { operators: jobListOperators },
    jobExplanation: { operators: jobExplanationOperators },
    replayJob: { operators: replayJobOperators },
    discardJob: { operators: discardJobOperators },
    retireApiVersion: { operators: retireOperators },
    pauseQueue: { operators: pauseQueueOperators },
    resumeQueue: { operators: resumeQueueOperators },
    consumerList: { operators: consumerListOperators },
    unparkStream: { operators: unparkStreamOperators },
    operatorToken: { operators: operatorTokenOperators },
    backend: { operators: backendOperators },
    tenant: { operators: tenantOperators },
    domain: { operators: domainOperators },
    flag: { operators: flagOperators },
    quota: { operators: quotaOperators },
    commandReceipt: { submitter },
    effectStatus: { signedIn: effectStatusSignedIn },
    effectStatusWatch: { signedIn: effectStatusWatchSignedIn },
    eraseSubject: { operators: subjectOperators },
  },
  reactions: { syncDomains, syncDomainsOnChange },
});

const app = defineApp({ id: 'only-core', modules: [] });
type OnlyCore = typeof app;

describe('the hand-written core module types (decision 104, S-11, S-26)', () => {
  test('CoreBase is what the DSL derives from the entity definitions', () => {
    expectTypeOf<CoreBase>().toEqualTypeOf<typeof derivedCoreBase>();
    expectTypeOf<CoreBase>().toExtend<AnyModuleBase>();
  });

  test('Core is a module of the app model and the value is typed Core', () => {
    expectTypeOf<Core>().toExtend<AnyModule>();
    expectTypeOf(core).toEqualTypeOf<Core>();
    expectTypeOf(derivedCore).toEqualTypeOf<Core>();
    expectTypeOf<Core['id']>().toEqualTypeOf<'core'>();
    expectTypeOf<OnlyCore['modules']>().toEqualTypeOf<readonly [Core]>();
  });

  test('the entities of S-26 and their fields', () => {
    expectTypeOf<keyof Core['entities']>().toEqualTypeOf<
      | 'backend'
      | 'tenant'
      | 'domain'
      | 'placement'
      | 'namespace'
      | 'operatorToken'
      | 'commandReceipt'
      | 'effect'
      | 'process'
      | 'flag'
      | 'quota'
      | 'tenantConfig'
    >();
    expectTypeOf<Row<OnlyCore, 'core.backend'>['name']>().toEqualTypeOf<string>();
    expectTypeOf<Row<OnlyCore, 'core.backend'>['status']>().toEqualTypeOf<'active' | 'suspended'>();
    expectTypeOf<Row<OnlyCore, 'core.tenant'>['backendId']>().toEqualTypeOf<Id<'core.backend'>>();
    expectTypeOf<Row<OnlyCore, 'core.tenant'>['domains']>().toEqualTypeOf<readonly string[]>();
    expectTypeOf<Row<OnlyCore, 'core.domain'>['tenantId']>().toEqualTypeOf<Id<'core.tenant'>>();
    expectTypeOf<Row<OnlyCore, 'core.operatorToken'>>().not.toHaveProperty('verifier');
  });

  test('the rows keep the insert shape the api sketch passes', () => {
    expectTypeOf<{
      name: 'acme';
      app: 'portal';
      placement: 'default';
    }>().toExtend<Insert<OnlyCore, 'core.backend'>>();
    expectTypeOf<{
      backendId: Id<'core.backend'>;
      name: 'Acme NV';
      domains: readonly ['acme.example'];
    }>().toExtend<Insert<OnlyCore, 'core.tenant'>>();
  });

  test('the actions of M1 are references of every app; set operations are off where S-26 says', () => {
    expectTypeOf<
      | 'core.backend.create'
      | 'core.backend.get'
      | 'core.backend.update'
      | 'core.tenant.create'
      | 'core.tenant.enter'
      | 'core.tenant.setApiVersion'
      | 'core.domain.get'
      | 'core.domain.query'
      | 'core.operatorToken.issue'
      | 'core.operatorToken.revoke'
      | 'core.introspect'
      | 'core.composition'
      | 'core.me'
      | 'core.capabilities'
      | 'core.apiUsage'
      | 'core.jobStats'
      | 'core.jobLanes'
      | 'core.jobList'
      | 'core.jobExplanation'
      | 'core.replayJob'
      | 'core.discardJob'
      | 'core.retireApiVersion'
      | 'core.pauseQueue'
      | 'core.resumeQueue'
      | 'core.consumerList'
      | 'core.unparkStream'
      | 'core.effectStatus'
      | 'core.effectStatusWatch'
      | 'core.commandReceipt.get'
      | 'core.effect.get'
      | 'core.flag.set'
      | 'core.flag.restoreRules'
      | 'core.flag.evaluate'
      | 'core.flag.get'
      | 'core.flag.query'
      | 'core.flag.history'
      | 'core.quota.set'
      | 'core.quota.get'
      | 'core.quota.query'
      | 'core.quota.history'
      | 'core.eraseSubject'
    >().toExtend<ActionRef<OnlyCore>>();
    expectTypeOf<
      | 'core.domain.create'
      | 'core.placement.create'
      | 'core.namespace.set'
      | 'core.commandReceipt.create'
      | 'core.effect.update'
      | 'core.process.archive'
      | 'core.operatorToken.create'
      | 'core.flag.create'
      | 'core.flag.update'
      | 'core.quota.create'
      | 'core.quota.update'
      | 'core.tenantConfig.get'
      | 'core.tenantConfig.create'
    >().not.toExtend<ActionRef<OnlyCore>>();
  });
});
