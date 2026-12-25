import {
  defineApiVersions,
  defineApp,
  defineEntity,
  defineModule,
  defineModuleBase,
  defineRule,
  defineVersionChange,
  field,
} from '@keelwerk/core';
import { expect, onTestFinished, test } from 'vitest';
import { startTestRuntime } from '../../src/harness/start-test-runtime.ts';
import { testCarrier } from '../../src/harness/test-carrier.ts';
import { testPrincipal } from '../../src/harness/test-principal.ts';
import { call, ok } from './support/core-actions-kit.ts';

const note = defineEntity({
  prefix: 'note',
  fields: { title: field.string(), status: field.enum(['open', 'locked']) },
});
const base = defineModuleBase({ id: 'desk', version: '2.0.0', entities: { note } });
const deny = { effect: 'deny', actions: ['update'], principal: 'user', reason: 'Closed.' } as const;
const desk = defineModule(base, {
  changes: {
    titleRename: defineVersionChange(base, {
      since: '2.0.0',
      surface: [{ entity: note, field: 'title', renamedFrom: 'name' }],
    }),
  },
  policies: {
    note: {
      a: defineRule(base, note, { ...deny, where: () => ({ status: 'locked' as const }) }),
      b: defineRule(base, note, { ...deny, where: () => ({ title: { startsWith: 'a' } }) }),
      c: defineRule(base, note, { ...deny, fields: ['title'] }),
    },
  },
});
const app = defineApp({
  id: 'desk-app',
  modules: [desk],
  api: defineApiVersions({ '2026-11-04': {}, '2026-11-11': { changes: ['desk.titleRename'] } }),
});

test('core.me marks a rule serverOnly where it names a field the API version of the call names otherwise', async () => {
  const runtime = await startTestRuntime(app, { tenants: ['acme'] });
  onTestFinished(() => runtime.stop());
  const rulesAt = async (version: string) => {
    const carrier = testCarrier(runtime.tenants.acme, testPrincipal('ada'));
    const headers = { ...carrier.headers, 'keelwerk-version': version };
    const { rules } = await ok(call(runtime.invoker, { ...carrier, headers }, 'core.me'));
    return (rules as { subject: string }[]).filter(({ subject }) => subject === 'desk.note');
  };
  const one = { action: ['update'], subject: 'desk.note', inverted: true, reason: 'Closed.' };
  const byStatus = { ...one, conditions: { status: 'locked' } };
  expect(await rulesAt('2026-11-11')).toEqual([
    byStatus,
    { ...one, conditions: { title: { $regex: '^a' } } },
    { ...one, fields: ['title'] },
  ]);
  expect(await rulesAt('2026-11-04')).toEqual([
    byStatus,
    { ...one, serverOnly: true },
    { ...one, fields: ['title'], serverOnly: true },
  ]);
});
