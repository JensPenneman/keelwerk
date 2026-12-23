import { beforeEach, describe, expect, test } from 'vitest';
import { followQuotas } from './support/quota-kit.ts';
import {
  boot,
  call,
  changedOf,
  controlRows,
  errorOf,
  golden,
  greetingOf,
  noticeEvents,
  okValue,
  onlyRow,
  plain,
  resetKit,
  seen,
  setOf,
  text,
} from './support/tenant-config-kit.ts';

beforeEach(resetKit);

describe('a tenant sets the configuration of a module', () => {
  test('a tenant owner changes a setting through knobs.config.set and peek reads it in that tenant only', async () => {
    const runtime = await boot();
    expect(okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'guten tag' }))).toEqual({
      fields: ['greeting'],
    });
    expect(await greetingOf(runtime, 'acme')).toBe('guten tag');
    expect(await greetingOf(runtime, 'globex')).toBe('hello');
  });

  test("the other tenant still reads the backend's value", async () => {
    const runtime = await boot({ config: { knobs: { greeting: 'hi' } } });
    expect(await greetingOf(runtime, 'acme')).toBe('hi');
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'guten tag' }));
    expect(await greetingOf(runtime, 'acme')).toBe('guten tag');
    expect(await greetingOf(runtime, 'globex')).toBe('hi');
  });

  test('the reaction sees config.changed naming the members only', async () => {
    const runtime = await boot();
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a', signingKey: 'plain-key-77' }));
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'b' }));
    expect(text(seen)).not.toContain('plain-key-77');
    golden(
      'config-changed-event-data',
      seen.map((one) => one.data),
    );
  });

  test('config.get withholds a set secret and the stored row holds a kwc1 tenant text', async () => {
    const runtime = await boot();
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a', signingKey: 'plain-key-77' }));
    const answer = okValue(await call(runtime, 'acme', 'knobs.config.get', {}));
    expect(answer).toEqual({ values: { greeting: 'a', signingKey: 'kw:withheld' } });
    expect(text(answer)).not.toContain('plain-key-77');
    const stored = await onlyRow(runtime);
    expect(text(stored)).not.toContain('plain-key-77');
    expect((stored.row.values as { signingKey: string }).signingKey).toMatch(
      new RegExp(
        `^kwc1\\.${runtime.backendId}\\.${runtime.tenants.acme.id}\\.knobs\\.signingKey\\.`,
      ),
    );
    golden(
      'tenant-config-row',
      plain(
        stored.row,
        new Map([
          [runtime.backendId, 'BACKEND'],
          [runtime.tenants.acme.id, 'ACME'],
          [String(stored.row.id), 'ROW'],
        ]),
      ),
    );
  });

  test('a set the shape rejects is validation and changes nothing', async () => {
    const runtime = await boot();
    expect(errorOf(await setOf(runtime, 'acme', 'knobs', { greeting: 5 }))).toMatchObject({
      kind: 'validation',
    });
    expect(await controlRows(runtime)).toEqual([]);
    expect(await noticeEvents(runtime, 'acme')).toEqual([]);
    expect(seen).toEqual([]);
  });

  test('a member the shape does not declare is validation', async () => {
    const runtime = await boot();
    expect(errorOf(await setOf(runtime, 'acme', 'knobs', { nope: 'x' }))).toMatchObject({
      kind: 'validation',
    });
    expect(await controlRows(runtime)).toEqual([]);
    expect(seen).toEqual([]);
  });

  test('core.config.set does not exist', async () => {
    const runtime = await boot();
    const unknown = errorOf(await call(runtime, 'acme', 'nothing.here', { values: {} }));
    const core = errorOf(await call(runtime, 'acme', 'core.config.set', { values: {} }));
    expect({ kind: core.kind, code: core.code }).toEqual({
      kind: unknown.kind,
      code: unknown.code,
    });
    expect(await controlRows(runtime)).toEqual([]);
  });

  test('a tenant override cannot change a quota value the cache resolves', async () => {
    const runtime = await boot({ config: { core: { quotas: { 'knobs.noteBytes': '4MiB' } } } });
    const { limits } = followQuotas(runtime as never);
    const scope = {
      level: 'tenant',
      backendId: runtime.backendId,
      tenantId: runtime.tenants.acme.id,
    } as const;
    const limit = async () =>
      (await limits.fresh()).limitOf(runtime.app.registry, scope, 'knobs.noteBytes');
    const before = await limit();
    expect(before).toEqual({ kind: 'bytes', value: 4 * 1024 * 1024 });
    for (const values of [
      { quotas: { 'knobs.noteBytes': '9MiB' } },
      { 'knobs.noteBytes': '9MiB' },
    ]) {
      expect(errorOf(await setOf(runtime, 'acme', 'knobs', values))).toMatchObject({
        kind: 'validation',
      });
    }
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }));
    expect(await limit()).toEqual(before);
  });

  test('a user without the rule is forbidden', async () => {
    const runtime = await boot();
    expect(errorOf(await setOf(runtime, 'acme', 'locked', { greeting: 'a' }))).toMatchObject({
      kind: 'forbidden',
    });
    expect(errorOf(await call(runtime, 'acme', 'locked.config.get', {}))).toMatchObject({
      kind: 'forbidden',
    });
    expect(await controlRows(runtime)).toEqual([]);
    expect(await noticeEvents(runtime, 'acme', 'locked')).toEqual([]);
  });
});

describe('the notice of a set', () => {
  test('the first set creates the notice and appends created then changed', async () => {
    const runtime = await boot();
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }));
    const events = await noticeEvents(runtime, 'acme');
    expect(events.map((event) => event.type)).toEqual([
      'knobs.config.created',
      'knobs.config.changed',
    ]);
    expect(events[1]?.data).toEqual({ set: { fields: ['greeting'], revision: 1 } });
  });

  test('a later set appends exactly one changed naming the members, revision + 1', async () => {
    const runtime = await boot();
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }));
    okValue(await setOf(runtime, 'acme', 'knobs', { signingKey: 'k', greeting: 'b' }));
    const events = await noticeEvents(runtime, 'acme');
    expect(events.map((event) => event.type)).toEqual([
      'knobs.config.created',
      'knobs.config.changed',
      'knobs.config.changed',
    ]);
    expect(events[2]?.data).toEqual({ set: { fields: ['greeting', 'signingKey'], revision: 2 } });
  });

  test('the same members set twice still append changed', async () => {
    const runtime = await boot();
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }));
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }));
    expect((await noticeEvents(runtime, 'acme')).map((event) => event.type)).toEqual([
      'knobs.config.created',
      'knobs.config.changed',
      'knobs.config.changed',
    ]);
    expect(changedOf('knobs')).toHaveLength(2);
  });

  test('a second set by the same user updates the control row to version 2', async () => {
    const runtime = await boot();
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'a' }));
    okValue(await setOf(runtime, 'acme', 'knobs', { signingKey: 'k' }));
    const stored = await onlyRow(runtime);
    expect(stored.row.version).toBe(2);
    expect(stored.row.values).toMatchObject({ greeting: 'a' });
    expect(Object.keys(stored.row.values as object).toSorted()).toEqual(['greeting', 'signingKey']);
    expect(stored.events.map((event) => event.type)).toEqual([
      'core.tenantConfig.created',
      'core.tenantConfig.changed',
    ]);
  });

  test('a module whose id has a hyphen stores, reads and notices its set', async () => {
    const runtime = await boot();
    expect(okValue(await setOf(runtime, 'acme', 'shop-knobs', { greeting: 'hej' }))).toEqual({
      fields: ['greeting'],
    });
    expect(okValue(await call(runtime, 'acme', 'shop-knobs.config.get', {}))).toEqual({
      values: { greeting: 'hej' },
    });
    expect(await greetingOf(runtime, 'acme', 'shop-knobs')).toBe('hej');
    expect(changedOf('shop-knobs').map((one) => one.data)).toEqual([
      { set: { fields: ['greeting'], revision: 1 } },
    ]);
    expect(changedOf('knobs')).toEqual([]);
  });

  test('core.tenantConfig has no action: get, query, create and update answer as an unknown action', async () => {
    const runtime = await boot();
    okValue(await setOf(runtime, 'acme', 'knobs', { greeting: 'guten tag' }));
    const stored = await onlyRow(runtime);
    const calls: [string, unknown][] = [
      ['core.tenantConfig.get', { id: stored.row.id }],
      ['core.tenantConfig.query', {}],
      ['core.tenantConfig.create', { values: { greeting: 'x' } }],
      ['core.tenantConfig.update', { id: stored.row.id, values: { greeting: 'x' } }],
    ];
    for (const [ref, input] of calls) {
      const error = errorOf(await call(runtime, 'acme', ref, input));
      expect(error, ref).toMatchObject({
        kind: 'not_implemented',
        code: 'core.not_implemented',
        message: `"${ref}" is not an action of this app.`,
      });
      expect(text(error), ref).not.toContain('guten tag');
      expect(text(error), ref).not.toContain('kwc1.');
    }
  });
});

describe('a secret member of a set', () => {
  test('the withheld marker given back as a secret value is validation and keeps the stored secret', async () => {
    const runtime = await boot();
    const commandId = (n: number) => `00000000-0000-7000-8000-${String(n).padStart(12, '0')}`;
    const first = { greeting: 'a', signingKey: 'first-key' };
    okValue(await setOf(runtime, 'acme', 'knobs', first, commandId(41)));
    const read = okValue(await call(runtime, 'acme', 'knobs.config.get', {})) as {
      values: Record<string, unknown>;
    };
    const refused = errorOf(
      await setOf(runtime, 'acme', 'knobs', { ...read.values, greeting: 'b' }, commandId(42)),
    );
    expect(refused).toMatchObject({
      kind: 'validation',
      issues: [{ path: ['knobs', 'signingKey'] }],
    });
    const stored = await onlyRow(runtime);
    expect(stored.row.version).toBe(1);
    const sealed = (stored.row.values as { signingKey: string }).signingKey;
    expect(await runtime.keys.reveal({} as never, { ref: sealed } as never, 'test')).toBe(
      'first-key',
    );
    expect(await greetingOf(runtime, 'acme')).toBe('a');
  });
});
