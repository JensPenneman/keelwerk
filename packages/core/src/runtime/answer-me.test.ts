import { describe, expect, test } from 'vitest';
import { entityDescriptor, fieldDescriptor, ruleEntry } from '../../test/authorization/fixtures.ts';
import { runtimeOperator } from '../principals/runtime-operator.ts';
import type { EntityEntry } from '../registry/entity-entry.ts';
import { answerMe } from './answer-me.ts';

const principal = { ...runtimeOperator, id: 'ops' };
const scope = { level: 'deployment' } as const;
const registry = {
  rules: new Map([
    [
      'doc.readMine',
      ruleEntry({
        id: 'doc.readMine',
        effect: 'allow',
        entity: 'doc.post',
        where: () => ({ members: { some: { userId: 'ops' } } }),
      }),
    ],
  ]),
};

describe('core.me and the rules it writes (section 8.7)', () => {
  test('a quantifier is written as the ids the relation reaches', async () => {
    const asked: string[] = [];
    const me = await answerMe(principal, scope, registry, async (entity, node) => {
      asked.push(`${entity}:${node.relation}`);
      return ['p1', 'p2'];
    });
    expect(asked).toEqual(['doc.post:members']);
    expect(me.rules).toEqual([
      expect.objectContaining({ subject: 'doc.post', conditions: { id: { $in: ['p1', 'p2'] } } }),
    ]);
  });

  test('a set the reach leaves open, or no reach at all, is serverOnly', async () => {
    const open = await answerMe(principal, scope, registry, async () => undefined);
    expect(open.rules).toEqual([expect.objectContaining({ serverOnly: true })]);
    const none = await answerMe(principal, scope, registry);
    expect(none.rules).toEqual([expect.objectContaining({ serverOnly: true })]);
  });

  test('the document has a wire text when a rule compares a wide integer', async () => {
    const wide = ruleEntry({
      id: 'doc.counted',
      effect: 'deny',
      entity: 'doc.post',
      where: () => ({ count: 5n }),
      reason: 'Counted.',
    });
    const me = await answerMe(principal, scope, { rules: new Map([[wide.id, wide]]) });
    expect(JSON.parse(JSON.stringify(me.rules))).toEqual([
      expect.objectContaining({ inverted: true, serverOnly: true }),
    ]);
  });

  test('a rule over a personal field is serverOnly, one over a serial carries its number', async () => {
    const descriptor = entityDescriptor('doc.post', {
      mail: fieldDescriptor('string', { personal: ['eq'] }),
      no: fieldDescriptor('serial'),
    });
    const deny = (id: string, where: Record<string, unknown>) =>
      ruleEntry({ id, effect: 'deny', entity: 'doc.post', where: () => where, reason: 'Closed.' });
    const rules = [deny('doc.a', { mail: 'closed@acme.example' }), deny('doc.b', { no: 1 })];
    const me = await answerMe(principal, scope, {
      rules: new Map(rules.map((one) => [one.id, one])),
      entities: new Map([['doc.post', { descriptor } as EntityEntry]]),
    });
    expect(me.rules).toEqual([
      expect.objectContaining({ serverOnly: true }),
      expect.objectContaining({ conditions: { no: 1 } }),
    ]);
    expect(me.rules[0]).not.toHaveProperty('conditions');
  });
});
