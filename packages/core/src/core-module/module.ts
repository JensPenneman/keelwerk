import { defineModule } from '../dsl/define-module.ts';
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
import type { Core } from './core-type.ts';
import { operators as apiUsageOperators } from './policies/api-usage/operators.ts';
import { operators as backendOperators } from './policies/backend/operators.ts';
import { submitter } from './policies/command-receipt/submitter.ts';
import { operators } from './policies/composition/operators.ts';
import { operators as consumerListOperators } from './policies/consumer-list/operators.ts';
import { operators as discardJobOperators } from './policies/discard-job/operators.ts';
import { operators as domainOperators } from './policies/domain/operators.ts';
import { signedIn as effectStatusSignedIn } from './policies/effect-status/signed-in.ts';
import { signedIn as effectStatusWatchSignedIn } from './policies/effect-status-watch/signed-in.ts';
import { operators as subjectOperators } from './policies/erase-subject/operators.ts';
import { operators as flagOperators } from './policies/flag/operators.ts';
import { signedIn } from './policies/introspect/signed-in.ts';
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

/** The implicit core module, always first in a selection (section 4.7). */
export const core: Core = defineModule(coreBase, {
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
    introspect: { signedIn },
    composition: { operators },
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
