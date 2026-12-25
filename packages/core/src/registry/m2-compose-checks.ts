import { checkAsyncTransientReactions } from './check-async-transient-reactions.ts';
import { checkContractProviders } from './check-contract-providers.ts';
import { checkCredentialShapes } from './check-credential-shapes.ts';
import { checkDataSubjectIndexes } from './check-data-subject-indexes.ts';
import { checkDeploymentGroups } from './check-deployment-groups.ts';
import { checkEffectSubjects } from './check-effect-subjects.ts';
import { checkEntitySubjects } from './check-entity-subjects.ts';
import { checkExecutorInputReads } from './check-executor-input-reads.ts';
import { checkExecutorQueues } from './check-executor-queues.ts';
import { checkJsonFlagDefaults } from './check-json-flag-defaults.ts';
import { checkKillSwitchDeclarations } from './check-kill-switch-declarations.ts';
import { checkObservesAll } from './check-observes-all.ts';
import { checkOwnModuleRuleIds } from './check-own-module-rule-ids.ts';
import { checkPendingEffectsWhere } from './check-pending-effects-where.ts';
import { checkPersonalInputOutsideTenant } from './check-personal-input-outside-tenant.ts';
import { checkPersonalOutsideTenant } from './check-personal-outside-tenant.ts';
import { checkPersonalScheduleInput } from './check-personal-schedule-input.ts';
import { checkPrincipalEntities } from './check-principal-entities.ts';
import { checkPrincipalFromRef } from './check-principal-from-ref.ts';
import { checkProcessEvents } from './check-process-events.ts';
import { checkQuotaDefaults } from './check-quota-defaults.ts';
import { checkSerialPartitions } from './check-serial-partitions.ts';
import { checkSettleWhere } from './check-settle-where.ts';
import { checkStreamDeclarations } from './check-stream-declarations.ts';
import { checkStreamOffload } from './check-stream-offload.ts';
import { checkVersionChanges } from './check-version-changes.ts';
import type { ComposableApp } from './composable-app.ts';
import type { CompositionProblem } from './composition-problem.ts';
import type { Registry } from './registry.ts';

/**
 * The M2 compose checks over a built registry; their problems join `registry.problems`, so a
 * warning reaches doctor and an error refuses the app at `defineApp`.
 */
export const m2ComposeChecks: readonly ((
  app: ComposableApp,
  registry: Registry,
) => readonly CompositionProblem[])[] = [
  checkDeploymentGroups,
  checkObservesAll,
  checkJsonFlagDefaults,
  checkKillSwitchDeclarations,
  checkQuotaDefaults,
  checkStreamOffload,
  checkVersionChanges,
  (_app, registry) => checkDataSubjectIndexes(registry.entities),
  (_app, registry) => checkEffectSubjects(registry.effects, registry.entities),
  (_app, registry) => checkEntitySubjects(registry.entities),
  (_app, registry) => checkExecutorInputReads(registry.effects, registry.executors),
  (_app, registry) => checkExecutorQueues(registry.executors),
  (_app, registry) => checkPersonalOutsideTenant(registry.entities),
  (_app, registry) => checkSerialPartitions(registry.entities),
  (_app, registry) =>
    checkPersonalInputOutsideTenant(registry.actions, registry.streams, registry.entities),
  (_app, registry) => checkPersonalScheduleInput(registry.schedules, registry.actions),
  checkPrincipalFromRef,
  checkPrincipalEntities,
  checkStreamDeclarations,
  checkProcessEvents,
  checkPendingEffectsWhere,
  checkSettleWhere,
  checkAsyncTransientReactions,
  checkCredentialShapes,
  checkContractProviders,
  (_app, registry) => checkOwnModuleRuleIds(registry.rules),
];
