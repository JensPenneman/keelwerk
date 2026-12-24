import type { DataAdapter, DataAdapterFactory, DeploymentDefinition } from '@keelwerk/core';
import { env } from '@keelwerk/core';
import { describe, expect, test } from 'vitest';
import { probeId } from '../../src/db/probe-id.ts';
import { doctorReadBounds } from '../../src/doctor/doctor-read-bounds.ts';
import { openWork } from '../../src/doctor/open-work.ts';
import { definitionOver, fakeControlStore } from '../support/fake-control-store.ts';
import { createFakeHost } from '../support/fake-host.ts';
import { stepTimers } from '../support/step-timers.ts';

const recorded = '0192f3a0-0000-7000-8000-000000000001';
const fake = createFakeHost();
const { schedule } = fake.host;

/** A deployment with the control store and the placements 'main' (every app) and 'archive' (one app) on the fake store. */
function deploymentOver(
  store: ReturnType<typeof fakeControlStore>,
  archive: DeploymentDefinition['control'] = {
    adapter: store.factory.id,
    url: 'postgres://u:p@h/a',
    apps: ['library'],
  },
  extra: readonly DataAdapterFactory[] = [],
): DeploymentDefinition {
  return {
    ...definitionOver(store),
    apps: [{ id: 'library' }, { id: 'shop' }] as never,
    infrastructure: [store.factory, ...extra],
    placements: { main: { adapter: store.factory.id, url: 'postgres://u:p@h/m' }, archive },
  };
}

const reasonOf = (opened: Awaited<ReturnType<typeof openWork>>): string =>
  opened.work.known ? '' : opened.work.reason;

describe('opening the placements to read their work', () => {
  test('a pglite or memory placement gives no work reader and opens nothing', async () => {
    const store = fakeControlStore({ recorded });
    const embedded = await openWork(
      deploymentOver(store, { adapter: 'pglite', url: '/nowhere/archive' }),
      {},
      schedule,
    );
    expect(reasonOf(embedded)).toContain('the placement archive is an embedded or in-memory store');
    const mem = fakeControlStore({ id: 'mem', dialect: 'memory' });
    const inMemory = await openWork(
      deploymentOver(store, { adapter: 'mem' }, [mem.factory]),
      {},
      schedule,
    );
    expect(reasonOf(inMemory)).toContain('the placement archive is an embedded or in-memory store');
    expect(inMemory.work).toMatchObject({ fix: 'nothing to do: doctor never opens such a store' });
    expect(store.created).toEqual([]);
    expect(mem.created).toEqual([]);
  });

  test('an unset url gives no work reader and opens nothing', async () => {
    const store = fakeControlStore({ recorded });
    const opened = await openWork(
      deploymentOver(store, { adapter: store.factory.id, url: env('ARCHIVE_URL') }),
      {},
      schedule,
    );
    expect(reasonOf(opened)).toBe(
      'the url of the placement archive reads an environment variable that is not set',
    );
    expect(store.created).toEqual([]);
  });

  test('a placement that does not connect gives no work reader with its message, and what was opened is closed', async () => {
    const store = fakeControlStore({
      recorded,
      connect: async (created) => {
        if (created === 3) throw new Error('connection refused');
      },
    });
    const opened = await openWork(deploymentOver(store), {}, schedule);
    expect(opened.work).toEqual({
      known: false,
      reason: 'the placement archive could not be opened: archive: connection refused',
      fix: 'check that the placement answers at the url of the deployment file, then run doctor again',
    });
    expect(store.created).toHaveLength(4);
    expect(store.closed.toSorted()).toEqual([0, 1, 2, 3]);
    expect(store.closing).toEqual([]);
  });

  test('the control store is probed, its recorded id read and the probe closed, then it is connected with that id; the other placements connect with the environment of doctor', async () => {
    const store = fakeControlStore({ recorded });
    await openWork(deploymentOver(store), {}, schedule);
    expect(store.created).toEqual([probeId, recorded, 'doctor', 'doctor']);
    expect(store.closed).toEqual([0]);
  });

  test('a control store with no recorded id gives no work reader, with the probe closed', async () => {
    const store = fakeControlStore();
    const opened = await openWork(deploymentOver(store), {}, schedule);
    expect(opened.work).toEqual({
      known: false,
      reason: 'no deployment id is recorded in the control store: the deployment has never started',
      fix: 'start the deployment, then run doctor again',
    });
    expect(store.created).toHaveLength(1);
    expect(store.closed).toEqual([0]);
  });

  test('a reachable deployment gives one source per hosted app plus the control root, all closed by close', async () => {
    const store = fakeControlStore({ recorded });
    const { create } = store.factory;
    const factory: DataAdapterFactory = {
      ...store.factory,
      create: (placement, environment) => {
        const adapter = create(placement, environment);
        return {
          ...adapter,
          unit: async (_namespace: unknown, _level: unknown, fn: (unit: unknown) => unknown) =>
            fn({
              consumers: {
                leases: async () => [
                  {
                    consumer: 'mail',
                    owner: 'o',
                    expiresAt: Temporal.Instant.from('2026-01-01T00:00:00Z'),
                  },
                ],
              },
            }),
        } as unknown as DataAdapter;
      },
    };
    const opened = await openWork(
      { ...deploymentOver(store), infrastructure: [factory] },
      {},
      schedule,
    );
    if (!opened.work.known) throw new Error(opened.work.reason);
    const leases = await opened.work.value.consumerLeases();
    expect(leases.map((lease) => lease.namespace)).toEqual([
      'control',
      'main/library',
      'main/shop',
      'archive/library',
    ]);
    expect(store.closed).toEqual([0]);
    await opened.close();
    expect(store.closed.toSorted()).toEqual([0, 1, 2, 3]);
  });

  test('a close that never settles does not hold close past the deadline', async () => {
    const store = fakeControlStore({ recorded, silent: ['close'] });
    const opened = await stepTimers(
      fake,
      openWork(deploymentOver(store), {}, schedule),
      store.asked,
      50,
    );
    expect(opened.work.known).toBe(true);
    await stepTimers(fake, opened.close(), undefined, 50);
    expect(store.closed.toSorted()).toEqual([0, 1, 2, 3]);
    expect(store.closing.toSorted()).toEqual([0, 1, 2, 3]);
    expect(fake.timers.some((timer) => timer.milliseconds === doctorReadBounds.deadlineMs)).toBe(
      true,
    );
  });

  test('a factory whose create throws gives no work reader; openWork does not throw', async () => {
    const store = fakeControlStore({ recorded });
    const throwing: DataAdapterFactory = {
      ...store.factory,
      create: (placement, environment) => {
        if (store.created.length >= 2) throw new Error('the driver is not installed');
        return store.factory.create(placement, environment);
      },
    };
    const opened = await openWork(
      { ...deploymentOver(store), infrastructure: [throwing] },
      {},
      schedule,
    );
    expect(reasonOf(opened)).toBe(
      'the placement main could not be opened: main: the driver is not installed',
    );
    expect(store.closed.toSorted()).toEqual([0, 1]);
  });
});
