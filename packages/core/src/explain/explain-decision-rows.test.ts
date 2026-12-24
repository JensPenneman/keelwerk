import { expect, test } from 'vitest';
import { context, entityAction, rule } from '../../test/authorization/fixtures.ts';
import { post } from '../../test/authorization/post-fixture.ts';
import type { ActionEntry } from '../registry/action-entry.ts';
import type { EntityEntry } from '../registry/entity-entry.ts';
import { explainDecision } from './explain-decision.ts';

const registry = {
  actions: new Map<string, ActionEntry>(),
  entities: new Map([['doc.post', { ref: 'doc.post', descriptor: post } as EntityEntry]]),
};
const rules = [rule({ id: 'doc.post.all', effect: 'allow', actions: ['*'], principal: 'user' })];
const notesOf = (action: ReturnType<typeof entityAction>): readonly string[] =>
  explainDecision({ registry, rules, action: action as unknown as ActionEntry, context: context() })
    .notes ?? [];
const create = entityAction('create', { generated: 'create' });
const update = entityAction('update', { generated: 'update' });

test("explain says a create's new row passes an allow's where and check and the field lists", () => {
  const created = (note: string) => note.startsWith('A row this call creates passes');
  expect(notesOf(create).some(created)).toBe(true);
  expect(notesOf(update).some(created)).toBe(false);
});

test('explain says each row a custom command of an entity writes is judged by what happened to it', () => {
  const note =
    'Each row of doc.post this command writes is judged by what happened to it: a row it creates by the rules of a create, a row it changes by the rules of a change (section 8.4).';
  for (const instance of [true, false]) {
    expect(notesOf(entityAction('stamp', { kind: 'command', instance }))).toContain(note);
  }
  expect(notesOf(update)).not.toContain(note);
});
