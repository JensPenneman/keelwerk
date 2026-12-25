import { describe, expect, test } from 'vitest';
import { context } from '../../test/authorization/fixtures.ts';
import type { AnyDraft } from '../protocol/any-draft.ts';
import type { Registry } from '../registry/registry.ts';
import { checkPrincipalRowIds } from './check-principal-row-ids.ts';

const registry = {
  entities: new Map([
    ['keys.key', { descriptor: { principal: 'keys.key' } }],
    ['keys.note', { descriptor: {} }],
  ]),
} as unknown as Registry;

const draft = (kind: string, entity: string) => ({ kind, entity, id: 'id-1' }) as AnyDraft;
const minted = (entity: string, value: string) => ({ kind: 'id', entity, value }) as const;
const refused = expect.objectContaining({ kind: 'internal', code: 'core.request_not_allowed' });

describe('checkPrincipalRowIds', () => {
  test.each([
    ['a minted id', 'user', draft('create', 'keys.key'), [minted('keys.key', 'id-1')], undefined],
    ['a named id', 'user', draft('create', 'keys.key'), [], refused],
    ['a named id of a service', 'service', draft('create', 'keys.key'), [], refused],
    [
      'an id minted for another entity',
      'user',
      draft('create', 'keys.key'),
      [minted('keys.note', 'id-1')],
      refused,
    ],
    [
      'another minted id',
      'user',
      draft('create', 'keys.key'),
      [minted('keys.key', 'id-2')],
      refused,
    ],
    ['a named id of an operator', 'operator', draft('create', 'keys.key'), [], undefined],
    [
      'a named id of a row that is no principal',
      'user',
      draft('create', 'keys.note'),
      [],
      undefined,
    ],
    ['a change of a row', 'user', draft('update', 'keys.key'), [], undefined],
  ] as const)('%s', (_name, kind, one, answers, expected) => {
    const { principal } = context(kind, 'p-1');
    let thrown: unknown;
    try {
      checkPrincipalRowIds(registry, principal, [one], answers);
    } catch (error) {
      thrown = error;
    }
    expect(thrown).toEqual(expected);
  });
});
