import type {
  AdapterEnvironment,
  DataAdapter,
  DataAdapterFactory,
  DeploymentDefinition,
  PlacementConfig,
} from '@keelwerk/core';
import type { CliHost } from '../context/cli-host.ts';
import { connectAdapter } from '../db/connect-adapter.ts';
import { controlRootNamespace } from '../db/control-root-namespace.ts';
import { namespaceOf } from '../db/namespace-of.ts';
import { probeId } from '../db/probe-id.ts';
import { recordedIdOf } from '../db/recorded-id-of.ts';
import { absent } from './absent.ts';
import { adapterEnvironmentOf } from './adapter-environment-of.ts';
import type { Fact } from './fact.ts';
import { factoryOf } from './factory-of.ts';
import { known } from './known.ts';
import { messageOf } from './message-of.ts';
import { namespaceSourceOf } from './namespace-source-of.ts';
import { pgliteId } from './pglite-id.ts';
import { placementConfigOf } from './placement-config-of.ts';
import { type PlacementSlot, placementSlotsOf } from './placement-slots-of.ts';
import { unanswered } from './unanswered.ts';
import { withinDeadline } from './within-deadline.ts';
import type { WorkReader, WorkSource } from './work-reader.ts';
import { workReaderOf } from './work-reader-of.ts';

interface Ready {
  readonly slot: PlacementSlot;
  readonly factory: DataAdapterFactory;
  readonly config: PlacementConfig;
}

const nothingOpened = async (): Promise<void> => undefined;

/** Why doctor reads no work, and what the operator can do about it. */
function unread(reason: string, fix: string): OpenedWork {
  return { work: absent(reason, fix), close: nothingOpened };
}

/** The factory and configuration of a placement, or why doctor does not open it. */
function readyOf(
  slot: PlacementSlot,
  definition: DeploymentDefinition,
  env: Readonly<Record<string, string | undefined>>,
): Ready | { readonly reason: string; readonly fix: string } {
  const { name, entry } = slot;
  const factory = factoryOf(definition.infrastructure, entry.adapter);
  if (entry.adapter === pgliteId || factory?.dialect === 'memory') {
    return {
      reason: `the placement ${name} is an embedded or in-memory store, which only the process that runs it can read`,
      fix: 'nothing to do: doctor never opens such a store',
    };
  }
  if (factory === undefined) {
    return {
      reason: `no infrastructure entry provides the ${entry.adapter} adapter of the placement ${name}`,
      fix: `add the ${entry.adapter} adapter to \`infrastructure\` in the deployment file`,
    };
  }
  const config = placementConfigOf(name, entry, env);
  if (config === undefined) {
    return {
      reason: `the url of the placement ${name} reads an environment variable that is not set`,
      fix: 'set the environment variable the url reads, then run doctor again',
    };
  }
  return { slot, factory, config };
}

/** The deployment id recorded in the control store, read over a probe connection that is closed again (as `openControl` does). */
async function recordedIdOverProbe(
  { factory, config }: Ready,
  environment: AdapterEnvironment,
  schedule: CliHost['schedule'],
): Promise<string | undefined> {
  const probe = await connectAdapter(
    'control',
    factory,
    config,
    { ...environment, deploymentId: probeId },
    schedule,
  );
  let answered = false;
  try {
    const recorded = await withinDeadline(schedule, recordedIdOf(probe.adapter), unanswered);
    answered = true;
    return recorded;
  } finally {
    const closing = probe.adapter.close(1000);
    if (answered)
      await withinDeadline(
        schedule,
        closing.catch(() => undefined),
        () => undefined,
      );
    else void closing.catch(() => undefined);
  }
}

/** The namespaces of a placement that doctor reads: the control root of the control store, every hosted app of the others. */
function sourcesOf(
  { name, apps }: PlacementSlot,
  isControl: boolean,
  adapter: DataAdapter,
  schedule: CliHost['schedule'],
): readonly WorkSource[] {
  if (isControl) {
    return [
      { label: 'control', source: namespaceSourceOf(adapter, controlRootNamespace, schedule) },
    ];
  }
  return apps.map((app) => ({
    label: `${name}/${app}`,
    source: namespaceSourceOf(adapter, namespaceOf(name, app), schedule),
  }));
}

/** What doctor holds of the placements' namespaces while the checks run, and the closing of what it opened. */
export interface OpenedWork {
  readonly work: Fact<WorkReader>;
  close(): Promise<void>;
}

/**
 * Opens every placement of the deployment, the control store first, to read the work of its
 * namespaces. The control store is connected with the deployment id recorded in it, the other
 * placements with doctor's environment. Doctor never opens a store that only the process running
 * it can read; a refusal is decided before anything is created. A placement that does not connect
 * gives the reason, and what was opened is closed. It never throws.
 */
export async function openWork(
  definition: DeploymentDefinition,
  env: Readonly<Record<string, string | undefined>>,
  schedule: CliHost['schedule'],
): Promise<OpenedWork> {
  const ready: Ready[] = [];
  for (const slot of placementSlotsOf(definition)) {
    const one = readyOf(slot, definition, env);
    if ('reason' in one) return unread(one.reason, one.fix);
    ready.push(one);
  }
  const adapters: DataAdapter[] = [];
  const close = async (): Promise<void> => {
    await Promise.allSettled(
      adapters.map(async (adapter) =>
        withinDeadline(
          schedule,
          adapter.close(1000).catch(() => undefined),
          () => undefined,
        ),
      ),
    );
  };
  const sources: WorkSource[] = [];
  let opening = 'control';
  try {
    for (const [index, one] of ready.entries()) {
      opening = one.slot.name;
      const environment = adapterEnvironmentOf(env);
      let deploymentId: string | undefined;
      if (index === 0) {
        deploymentId = await recordedIdOverProbe(one, environment, schedule);
        if (deploymentId === undefined) {
          return unread(
            'no deployment id is recorded in the control store: the deployment has never started',
            'start the deployment, then run doctor again',
          );
        }
      }
      const { adapter } = await connectAdapter(
        one.slot.name,
        one.factory,
        one.config,
        deploymentId === undefined ? environment : { ...environment, deploymentId },
        schedule,
      );
      adapters.push(adapter);
      sources.push(...sourcesOf(one.slot, index === 0, adapter, schedule));
    }
  } catch (error) {
    await close();
    return unread(
      `the placement ${opening} could not be opened: ${messageOf(error)}`,
      'check that the placement answers at the url of the deployment file, then run doctor again',
    );
  }
  return { work: known(workReaderOf(sources, () => Temporal.Now.instant())), close };
}
