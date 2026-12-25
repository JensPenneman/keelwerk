import { describe, expect, test } from 'vitest';
import { context, rule } from '../../test/authorization/fixtures.ts';
import type { FieldKind } from '../storage/field-kind.ts';
import { exportCaslRules } from './export-casl-rules.ts';
import type { ExportKind } from './reads-as-written.ts';

const user = context();
const base = { id: 'doc.post.one', principal: 'user', reason: 'Locked.' } as const;
const { principal, scope } = user;

/** The entry of one rule, its fields read as `fieldKind` says. */
const written = (part: object, fieldKind?: (field: string) => ExportKind) =>
  exportCaslRules({
    rules: [rule({ ...base, effect: 'deny', ...part })],
    principal,
    scope,
    ...(fieldKind === undefined ? {} : { fieldKind: (_entity, field) => fieldKind(field) }),
  })[0];

describe('the fields and names of an exported rule (section 8.7)', () => {
  test('a rule over a module-level action names no fields, whatever its list', () => {
    const subject = { module: 'doc' };
    for (const effect of ['allow', 'deny'] as const) {
      const one = written({ effect, subject, actions: ['publish'], fields: ['status'] });
      expect(one).toMatchObject({ action: ['publish'], subject: 'doc' });
      expect(one).not.toHaveProperty('fields');
    }
  });

  test('a selector that names an action by its reference is exported by its name', () => {
    expect(written({ subject: {}, actions: ['doc.post.update', 'doc.publish'] })).toMatchObject({
      action: ['publish', 'update'],
      subject: 'all',
      serverOnly: true,
    });
  });

  test("a reference to an action outside a rule's target stays a reference", () => {
    const actions = ['tag.label.update', 'doc.post.archive'];
    expect(written({ effect: 'allow', actions })).toMatchObject({
      action: ['archive', 'tag.label.update'],
      subject: 'doc.post',
    });
    const subject = { module: 'doc' };
    const ofModule = written({ effect: 'allow', subject, actions: ['tag.publish', ...actions] });
    expect(ofModule).toMatchObject({ action: ['post.archive', 'tag.label.update', 'tag.publish'] });
  });

  test("a rule that names a field a client's row does not carry is the server's", () => {
    const kinds = (field: string) => (field === 'gone' ? 'absent' : 'string');
    const server = expect.objectContaining({ serverOnly: true });
    for (const where of [{ gone: 'a' }, { gone: { isNull: true } }, { not: { gone: 'a' } }])
      expect(written({ where: () => where }, kinds)).toEqual(server);
    expect(written({ fields: ['note', 'gone'] }, kinds)).toEqual(server);
    expect(written({ where: () => ({ status: 'a' }), fields: ['note'] }, kinds)).not.toEqual(
      server,
    );
  });

  test("an allow with an empty field list is the server's and carries no fields", () => {
    const one = written({ effect: 'allow', actions: ['update'], fields: [] });
    expect(one).toMatchObject({ action: ['update'], subject: 'doc.post', serverOnly: true });
    expect(one).not.toHaveProperty('fields');
  });

  test('an or of no conditions is written as a condition that matches no row', () => {
    const where = () => ({ status: 'a', or: [] });
    const one = written({ effect: 'allow', actions: ['update'], where }, () => 'string');
    expect(one?.conditions).toEqual({ $and: [{ status: 'a' }, { $nor: [{}] }] });
  });

  test('a rule over a module names its reads one by one and carries no read', () => {
    const one = written({ effect: 'allow', subject: { module: 'doc' }, actions: ['read'] });
    expect(one?.action).toEqual(['changes', 'get', 'history', 'query', 'queryChanges', 'watch']);
  });

  test("a set or a list compares by contains alone, else it is the server's", () => {
    for (const kind of ['set', 'list'] satisfies FieldKind[]) {
      const tags = (where: object) => written({ where: () => ({ tags: where }) }, () => kind);
      for (const where of [{ eq: 'a' }, { ne: 'a' }, { in: ['a'] }, { nin: ['a'] }, { gt: 5 }])
        expect(tags(where)).toMatchObject({ serverOnly: true });
      expect(tags({ contains: 'a' })?.conditions).toEqual({ tags: 'a' });
      expect(tags({ isNull: false })?.conditions).toEqual({ tags: { $ne: null } });
    }
  });
});
