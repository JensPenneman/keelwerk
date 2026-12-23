import { beforeEach, describe, expect, test } from 'vitest';
import {
  boot,
  call,
  changedOf,
  commandId,
  controlRows,
  errorOf,
  failing,
  greetingOf,
  noticeEvents,
  okValue,
  onlyRow,
  resetKit,
  seen,
  setOf,
  type TenantName,
} from './support/tenant-config-kit.ts';

beforeEach(resetKit);

describe('a repeat of a set under one command id', () => {
  test('two tenants with one command id both store their values and each reads only its own', async () => {
    const runtime = await boot();
    const id = commandId(1);
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, id));
    okValue(await setOf(runtime, 'globex', 'knobs', { greeting: 'g' }, id));
    expect(await greetingOf(runtime, 'acme')).toBe('a');
    expect(await greetingOf(runtime, 'globex')).toBe('g');
    expect(okValue(await call(runtime, 'acme', 'knobs.config.get', {}))).toEqual({
      values: { greeting: 'a' },
    });
    expect(okValue(await call(runtime, 'globex', 'knobs.config.get', {}))).toEqual({
      values: { greeting: 'g' },
    });
    expect(await controlRows(runtime)).toHaveLength(2);
    for (const tenant of ['acme', 'globex'] as const) {
      expect(seen.filter((one) => one.tenant === runtime.tenants[tenant].id)).toHaveLength(1);
    }
  });

  test('two modules with one command id: the second is core.idempotency_mismatch and stores and sends nothing', async () => {
    const runtime = await boot();
    const id = commandId(2);
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, id));
    const refused = errorOf(await setOf(runtime, 'acme', 'shop-knobs', { greeting: 'a' }, id));
    expect(refused.code).toBe('core.idempotency_mismatch');
    const rows = await controlRows(runtime);
    expect(rows.map((one) => [one.row.module, one.row.version])).toEqual([['knobs', 1]]);
    expect(changedOf('shop-knobs')).toEqual([]);
    expect(await noticeEvents(runtime, 'acme', 'shop-knobs')).toEqual([]);
    expect(changedOf('knobs')).toHaveLength(1);
  });

  test("two modules with one command id after the first one's second step failed: the second is core.idempotency_mismatch and stores and sends nothing", async () => {
    const runtime = await boot();
    const id = commandId(3);
    failing.on = true;
    errorOf(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, id));
    failing.on = false;
    const refused = errorOf(await setOf(runtime, 'acme', 'shop-knobs', { greeting: 'a' }, id));
    expect(refused.code).toBe('core.idempotency_mismatch');
    const rows = await controlRows(runtime);
    expect(rows.map((one) => [one.row.module, one.row.version])).toEqual([['knobs', 1]]);
    expect(seen).toEqual([]);
    expect(await noticeEvents(runtime, 'acme', 'shop-knobs')).toEqual([]);
  });

  test('a command id the tenant first used for another action is core.idempotency_mismatch and stores and sends nothing', async () => {
    const runtime = await boot();
    const id = commandId(4);
    okValue(await call(runtime, 'acme', 'knobs.ping', {}, id));
    const refused = errorOf(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, id));
    expect(refused.code).toBe('core.idempotency_mismatch');
    expect(await controlRows(runtime)).toEqual([]);
    expect(seen).toEqual([]);
    expect(await noticeEvents(runtime, 'acme')).toEqual([]);
  });

  test('a repeat with other values is core.idempotency_mismatch and stores and sends nothing', async () => {
    const runtime = await boot();
    const first = commandId(5);
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, first));
    expect(errorOf(await setOf(runtime, 'acme', 'knobs', { greeting: 'other' }, first)).code).toBe(
      'core.idempotency_mismatch',
    );
    const afterSuccess = await onlyRow(runtime);
    expect(afterSuccess.row).toMatchObject({ version: 1, values: { greeting: 'a' } });
    expect(seen).toHaveLength(1);

    const second = commandId(6);
    failing.on = true;
    errorOf(await setOf(runtime, 'globex', 'knobs', { greeting: 'g' }, second));
    failing.on = false;
    expect(
      errorOf(await setOf(runtime, 'globex', 'knobs', { greeting: 'other' }, second)).code,
    ).toBe('core.idempotency_mismatch');
    const rows = await controlRows(runtime);
    const rowOf = (tenant: TenantName) =>
      rows.find((one) => one.row.tenantId === runtime.tenants[tenant].id)?.row;
    expect(rowOf('acme')).toMatchObject({ version: 1, values: { greeting: 'a' } });
    expect(rowOf('globex')).toMatchObject({ version: 1, values: { greeting: 'g' } });
    expect(seen).toHaveLength(1);
  });

  test('a failure between the two units leaves the call repeatable', async () => {
    const runtime = await boot();
    failing.on = true;
    expect(
      errorOf(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, commandId(7))),
    ).toMatchObject({
      kind: 'internal',
    });
    const stored = await onlyRow(runtime);
    expect(stored.row).toMatchObject({ version: 1, values: { greeting: 'a' } });
    expect(seen).toEqual([]);
    expect(await noticeEvents(runtime, 'acme')).toEqual([]);
  });

  test('a repeat with the same values after a failed second step finishes the call and sends config.changed once', async () => {
    const runtime = await boot();
    const id = commandId(8);
    failing.on = true;
    errorOf(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, id));
    failing.on = false;
    expect(okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, id))).toEqual({
      fields: ['greeting'],
    });
    const stored = await onlyRow(runtime);
    expect(stored.row.version).toBe(1);
    expect(stored.events).toHaveLength(1);
    expect(changedOf('knobs')).toHaveLength(1);
    expect(await greetingOf(runtime, 'acme')).toBe('a');
  });

  test('a repeat after success emits none', async () => {
    const runtime = await boot();
    const id = commandId(9);
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, id));
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, id));
    expect(changedOf('knobs')).toHaveLength(1);
    expect(await noticeEvents(runtime, 'acme')).toHaveLength(2);
  });

  test('a true repeat after success replays: the same answer, marked replayed, no control write, no event', async () => {
    const runtime = await boot();
    const id = commandId(10);
    const first = await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, id);
    const before = await onlyRow(runtime);
    const repeat = await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }, id);
    expect(first).toMatchObject({ ok: true, value: { fields: ['greeting'] } });
    expect(first).not.toHaveProperty('replayed');
    expect(repeat).toMatchObject({ ok: true, value: { fields: ['greeting'] }, replayed: true });
    const after = await onlyRow(runtime);
    expect(after.row.version).toBe(1);
    expect(after).toEqual(before);
    expect(changedOf('knobs')).toHaveLength(1);
    expect(await noticeEvents(runtime, 'acme')).toHaveLength(2);
  });

  test('a repeat that changes only a secret value answers as the first call and keeps the first secret', async () => {
    const runtime = await boot();
    const id = commandId(11);
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a', signingKey: 'first-key' }, id));
    const before = await onlyRow(runtime);
    const repeat = await setOf(
      runtime,
      'acme',
      'knobs',
      { greeting: 'a', signingKey: 'second-key' },
      id,
    );
    expect(repeat).toMatchObject({
      ok: true,
      value: { fields: ['greeting', 'signingKey'] },
      replayed: true,
    });
    const after = await onlyRow(runtime);
    expect(after.row.values).toEqual(before.row.values);
    expect(after.row.version).toBe(1);
    expect(changedOf('knobs')).toHaveLength(1);
  });
});
