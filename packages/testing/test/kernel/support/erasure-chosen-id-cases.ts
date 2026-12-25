import type { SubjectId, Unit } from '@keelwerk/core';
import { expect, test } from 'vitest';
import { createLocalClient } from '../../../src/harness/create-local-client.ts';
import { testPrincipal } from '../../../src/harness/test-principal.ts';
import { type BackendHost, bootBackend, type Tenant } from './erasure-backend-kit.ts';
import { touchAs } from './erasure-backend-stamp.ts';

/** The cases of rows whose creator named their id, the same on every adapter. */
export function chosenIdCases(host: BackendHost, adapter: string): void {
  const world = async () => {
    const t = await bootBackend(host);
    const as = (subject: string | null, tenant: Tenant) =>
      createLocalClient(t.runtime, { principal: testPrincipal(subject), tenant });
    const enrol = async (email: string) =>
      (await t.make('acme', 'bk.enrol', { email })) as SubjectId;
    const [ada, bea] = [await enrol('ada@example.test'), await enrol('bea@example.test')];
    const acme = {
      level: 'tenant',
      backendId: t.runtime.backendId,
      tenantId: t.runtime.tenants.acme?.id ?? '',
    } as const;
    const inAcme = <T>(fn: (unit: Unit) => Promise<T>) =>
      t.runtime.adapter.unit(t.runtime.namespace, acme, fn);
    return { ...t, as, ada, bea, acme, inAcme };
  };
  const options = { timeout: 120_000 };

  test(
    `an erasure keeps the principal of another tenant whose id a row of the subject carries (${adapter})`,
    options,
    async () => {
      const t = await world();
      const session = await t.make('globex', 'bk.open', { ownerId: t.bea });
      const found = await t.recorded(session);
      await t.as(t.ada, 'acme').invoke('bk.keep', { id: session, ownerId: t.ada });

      await t.erase(t.ada);

      expect(await t.opens(found as never)).toBe(true);
      expect(await t.tombstones(found.keyId)).toEqual([]);
      expect(t.sinkTombstones(found.keyId)).toEqual([]);
    },
  );

  test(
    `an erasure keeps the principal of another person in the tenant whose id a row of the subject carries (${adapter})`,
    options,
    async () => {
      const t = await world();
      const session = await t.make('acme', 'bk.open', { ownerId: t.bea });
      expect((await touchAs(t.runtime, t.acme.tenantId, session, session)).ok).toBe(true);
      await t.as(t.ada, 'acme').invoke('bk.keep', { id: session, ownerId: t.ada });

      await t.erase(t.ada);

      const key = `principal:${session}`;
      const live = await t.inAcme((unit) => unit.keys.liveValueKeys([key]));
      expect(live).toEqual([key]);
      expect(await t.tombstones(key)).toEqual([]);
    },
  );

  test(
    `an erasure purges the receipt of an anonymous command that wrote a row of the subject, whatever the row's entity (${adapter})`,
    options,
    async () => {
      const t = await world();
      const [commandId, id] = [crypto.randomUUID(), crypto.randomUUID()];
      await t.as(null, 'acme').invoke('bk.keep', { id, ownerId: t.ada }, { commandId });
      const kept = () =>
        t.inAcme(async (unit) => (await unit.receipts.get(commandId)) !== undefined);
      expect(await kept()).toBe(true);

      await t.erase(t.ada);

      expect(await kept()).toBe(false);
    },
  );

  test(
    `a new row of an entity whose rows are principals takes a minted id, or the id an operator names (${adapter})`,
    options,
    async () => {
      const t = await world();
      const id = crypto.randomUUID();
      const sessions = () => t.inAcme((unit) => unit.events.readStream({ type: 'bk.session', id }));
      await expect(
        t.as(t.ada, 'acme').invoke('bk.bring', { id, ownerId: t.ada }),
      ).rejects.toMatchObject({ kind: 'internal', code: 'core.request_not_allowed' });
      expect(await sessions()).toEqual([]);

      expect(await t.make('acme', 'bk.bring', { id, ownerId: t.ada })).toBe(id);
      expect(await sessions()).toHaveLength(1);
      // The same command under a minted id, for the same caller.
      const minted = await t.as(t.ada, 'acme').invoke('bk.bring', { ownerId: t.ada });
      expect(minted.id).not.toBe(id);
    },
  );
}
