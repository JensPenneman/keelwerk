import type { ReactionPart } from '../dsl/define-reaction.ts';
import type { RulePart } from '../dsl/define-rule.ts';
import type { EffectStatus } from '../effects/effect-status.ts';
import type { ClientFlagDocument } from '../flags/client-flag-document.ts';
import type { FlagTargeting } from '../flags/flag-targeting.ts';
import type { Id } from '../ids/id.ts';
import type { CapabilitiesDocument } from '../invoker/capabilities-document.ts';
import type { JobReference } from '../jobs/job-reference.ts';
import type { ErasureReason } from '../ledger/erasure-reasons.ts';
import type { RowOutput } from '../model/action-part.ts';
import type { ModuleOf } from '../model/module-of.ts';
import type { ApiSurface } from '../surface/api-surface.ts';
import type { CompositionReportDocument } from '../surface/composition-report-document.ts';
import type { Empty } from '../types/empty.ts';
import type { ApiUsageDocument } from './api-usage-document.ts';
import type { ApiVersionRetirement } from './api-version-retirement.ts';
import type { ConsumerListDocument } from './consumer-list-document.ts';
import type {
  ApiUsageInput,
  AsyncCommand,
  BackendCreate,
  CoreCommand,
  CoreInputQuery,
  CoreQuery,
  CoreSubscription,
  EffectStatusInput,
  EffectStatusWatchInput,
  FlagCommand,
  FlagCreate,
  FlagQuery,
  OperatorsRule,
  QuotaCreate,
  TenantCommand,
  TenantCreate,
  TokenCommand,
  TokenCreate,
} from './core-action-aliases-type.ts';
import type { CoreBase } from './core-base-type.ts';
import type { JobExplanationDocument } from './job-explanation-document.ts';
import type { JobLanesDocument } from './job-lanes-document.ts';
import type { JobListDocument } from './job-list-document.ts';
import type { JobLanesInput, JobListInput, JobStatsInput } from './job-query-inputs.ts';
import type { JobStatsDocument } from './job-stats-document.ts';
import type { MeDocument } from './me-document.ts';
import type { ParkedStreamReference } from './parked-stream-reference.ts';
import type { QueuePauseDocument } from './queue-pause-document.ts';
import type { PauseQueueInput, ResumeQueueInput } from './queue-pause-inputs.ts';
import type { UnparkStreamDocument } from './unpark-stream-document.ts';

/** The module literal of the core: the parts the core mounts (S-26, section 3.1). */
export interface CoreLiteral {
  readonly actions: {
    readonly introspect: CoreQuery<ApiSurface>;
    readonly composition: CoreQuery<CompositionReportDocument>;
    readonly me: CoreQuery<MeDocument>;
    readonly capabilities: CoreQuery<CapabilitiesDocument>;
    readonly apiUsage: CoreInputQuery<ApiUsageInput, ApiUsageDocument>;
    readonly jobStats: CoreInputQuery<JobStatsInput, JobStatsDocument>;
    readonly jobLanes: CoreInputQuery<JobLanesInput, JobLanesDocument>;
    readonly jobList: CoreInputQuery<JobListInput, JobListDocument>;
    readonly jobExplanation: CoreInputQuery<JobReference, JobExplanationDocument>;
    readonly replayJob: CoreCommand<JobReference, { readonly replayed: boolean }>;
    readonly discardJob: CoreCommand<JobReference, { readonly discarded: boolean }>;
    readonly retireApiVersion: CoreCommand<
      { readonly app: string; readonly version: string },
      ApiVersionRetirement
    >;
    readonly pauseQueue: CoreCommand<PauseQueueInput, QueuePauseDocument>;
    readonly resumeQueue: CoreCommand<ResumeQueueInput, { readonly resumed: boolean }>;
    readonly consumerList: CoreQuery<ConsumerListDocument>;
    readonly unparkStream: CoreCommand<ParkedStreamReference, UnparkStreamDocument>;
    readonly effectStatus: CoreInputQuery<EffectStatusInput, EffectStatus>;
    readonly effectStatusWatch: CoreSubscription<EffectStatusWatchInput, EffectStatus>;
    readonly eraseSubject: AsyncCommand<
      { readonly subjectId: string; readonly reason: ErasureReason },
      { readonly streams: number }
    >;
  };
  readonly policies: {
    readonly introspect: {
      readonly signedIn: RulePart<CoreBase, CoreQuery<ApiSurface>, readonly []>;
    };
    readonly composition: OperatorsRule<CoreQuery<CompositionReportDocument>>;
    readonly apiUsage: OperatorsRule<CoreInputQuery<ApiUsageInput, ApiUsageDocument>>;
    readonly jobStats: OperatorsRule<CoreInputQuery<JobStatsInput, JobStatsDocument>>;
    readonly jobLanes: OperatorsRule<CoreInputQuery<JobLanesInput, JobLanesDocument>>;
    readonly jobList: OperatorsRule<CoreInputQuery<JobListInput, JobListDocument>>;
    readonly jobExplanation: OperatorsRule<CoreInputQuery<JobReference, JobExplanationDocument>>;
    readonly replayJob: OperatorsRule<CoreCommand<JobReference, { readonly replayed: boolean }>>;
    readonly discardJob: OperatorsRule<CoreCommand<JobReference, { readonly discarded: boolean }>>;
    readonly retireApiVersion: OperatorsRule<
      CoreCommand<{ readonly app: string; readonly version: string }, ApiVersionRetirement>
    >;
    readonly pauseQueue: OperatorsRule<CoreCommand<PauseQueueInput, QueuePauseDocument>>;
    readonly resumeQueue: OperatorsRule<
      CoreCommand<ResumeQueueInput, { readonly resumed: boolean }>
    >;
    readonly consumerList: OperatorsRule<CoreQuery<ConsumerListDocument>>;
    readonly unparkStream: OperatorsRule<CoreCommand<ParkedStreamReference, UnparkStreamDocument>>;
    readonly operatorToken: {
      readonly operators: RulePart<CoreBase, 'operatorToken', readonly ['*']>;
    };
    readonly backend: { readonly operators: RulePart<CoreBase, 'backend', readonly ['*']> };
    readonly tenant: { readonly operators: RulePart<CoreBase, 'tenant', readonly ['*']> };
    readonly domain: { readonly operators: RulePart<CoreBase, 'domain', readonly ['*']> };
    readonly flag: { readonly operators: RulePart<CoreBase, 'flag', readonly ['*']> };
    readonly quota: { readonly operators: RulePart<CoreBase, 'quota', readonly ['*']> };
    readonly commandReceipt: {
      readonly submitter: RulePart<CoreBase, 'commandReceipt', readonly ['get', 'watch']>;
    };
    readonly effectStatus: {
      readonly signedIn: RulePart<
        CoreBase,
        CoreInputQuery<EffectStatusInput, EffectStatus>,
        readonly []
      >;
    };
    readonly effectStatusWatch: {
      readonly signedIn: RulePart<
        CoreBase,
        CoreSubscription<EffectStatusWatchInput, EffectStatus>,
        readonly []
      >;
    };
    readonly eraseSubject: OperatorsRule<
      AsyncCommand<
        { readonly subjectId: string; readonly reason: ErasureReason },
        { readonly streams: number }
      >
    >;
  };
  readonly reactions: {
    readonly syncDomains: ReactionPart<CoreBase>;
    readonly syncDomainsOnChange: ReactionPart<CoreBase>;
  };
  readonly entityActions: {
    readonly backend: {
      readonly create: BackendCreate<
        {
          readonly name: string;
          readonly app: string;
          readonly placement: string;
          readonly apiVersion?: string | undefined;
          readonly config?: Record<string, unknown> | undefined;
        },
        { readonly id: Id<'core.backend'> }
      >;
    };
    readonly tenant: {
      readonly create: TenantCreate<
        {
          readonly backendId: Id<'core.backend'>;
          readonly name: string;
          readonly placement?: string | undefined;
          readonly apiVersion?: string | undefined;
          readonly domains?: readonly string[] | undefined;
        },
        { readonly id: Id<'core.tenant'> }
      >;
      readonly enter: TenantCommand<{ readonly reason: string }>;
      readonly setApiVersion: TenantCommand<{ readonly apiVersion: string }>;
    };
    readonly operatorToken: {
      readonly issue: TokenCreate<
        { readonly label: string; readonly ttl?: string | undefined },
        {
          readonly id: Id<'core.operatorToken'>;
          readonly token: string;
          readonly expiresAt: Temporal.Instant;
        }
      >;
      readonly revoke: TokenCommand<Empty, RowOutput<'core.operatorToken'>>;
    };
    readonly flag: {
      readonly set: FlagCreate<
        {
          readonly key: string;
          readonly backendId?: Id<'core.backend'> | undefined;
          readonly targeting: FlagTargeting;
          readonly reason: string;
        },
        { readonly id: Id<'core.flag'>; readonly ruleVersion: number }
      >;
      readonly restoreRules: FlagCommand<{ readonly reason: string; readonly ifVersion: number }>;
      readonly evaluate: FlagQuery<{ readonly key: string }, ClientFlagDocument>;
    };
    readonly quota: {
      readonly set: QuotaCreate<
        {
          readonly dimension: string;
          readonly backendId: Id<'core.backend'>;
          readonly tenantId: Id<'core.tenant'>;
          readonly limit: string;
          readonly reason: string;
        },
        { readonly id: Id<'core.quota'>; readonly version: number }
      >;
    };
  };
}

/** The implicit core module, always first in a selection (decision 104, section 4.7). */
export interface Core extends ModuleOf<CoreBase, CoreLiteral> {}
