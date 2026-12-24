import { describe, expect, test } from 'vitest';
import { entityDescriptor, fieldDescriptor } from '../../test/authorization/fixtures.ts';
import type { FieldDescriptor } from '../storage/field-descriptor.ts';
import { createRowMatcher } from './create-row-matcher.ts';

/** A personal text field compared through a built-in normaliser. */
function personalText(normaliser: string): FieldDescriptor {
  const field = fieldDescriptor('string', { personal: ['eq', 'contains'] });
  if (field.personal === false) throw new Error('the field is personal');
  return { ...field, personal: { ...field.personal, normalize: { id: normaliser, version: 1 } } };
}

const offer = entityDescriptor('shop.offer', {
  price: fieldDescriptor('decimal'),
  from: fieldDescriptor('instant'),
  parent: fieldDescriptor('ref'),
  code: fieldDescriptor('string'),
  mail: personalText('email'),
  name: personalText('nfc'),
});
const id = '01a2a851-0f81-7052-bbcc-5fa6c22ddf5e';
const upper = id.toUpperCase();
const row = {
  id,
  price: '10.00',
  from: Temporal.Instant.from('2026-01-01T10:00:00.123456Z'),
  parent: id,
  code: 'b',
  mail: 'Ada@Acme.example',
  name: 'Zoe\u0308',
};
const at = (text: string) => Temporal.Instant.from(`2026-01-01T10:00:00${text}Z`);

describe('createRowMatcher compares by the kind of a field', () => {
  test.each([
    ['price', 'lte', '200.00', true],
    ['price', 'lte', '9.5', false],
    ['price', 'gt', '5.00', true],
    ['price', 'eq', '10', true],
    ['price', 'ne', '10.0', false],
    ['price', 'in', ['1', '10.0'], true],
    ['price', 'nin', ['10'], false],
    ['from', 'eq', at('.123'), true],
    ['from', 'eq', at('.123999'), true],
    ['from', 'lt', at('.1239'), false],
    ['from', 'lt', at('.124'), true],
    ['from', 'nin', [at('.1231')], false],
    ['id', 'eq', upper, true],
    ['parent', 'eq', upper, true],
    ['parent', 'in', [upper], true],
    ['parent', 'ne', upper, false],
    ['code', 'eq', 'B', false],
    ['code', 'lt', '10', false],
    ['mail', 'eq', 'ada@acme.example', true],
    ['mail', 'nin', ['ADA@acme.example'], false],
    ['mail', 'eq', 'bob@acme.example', false],
    ['name', 'eq', 'Zo\u00eb', true],
    ['name', 'eq', 'zo\u00eb', false],
  ] as const)('%s %s %s: %s', async (field, op, value, expected) => {
    const where = { op, field, value } as never;
    const matches = await createRowMatcher([where], [row], { entity: offer });
    expect(matches(where, row)).toBe(expected);
  });
});
