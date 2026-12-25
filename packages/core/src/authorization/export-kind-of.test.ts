import { expect, test } from 'vitest';
import { entityDescriptor, fieldDescriptor } from '../../test/authorization/fixtures.ts';
import type { FieldDescriptor } from '../storage/field-descriptor.ts';
import type { FieldKind } from '../storage/field-kind.ts';
import { exportKindOf } from './export-kind-of.ts';

const plain = (kind: FieldKind, rest: Partial<FieldDescriptor> = {}) => ({
  ...fieldDescriptor(kind),
  ...rest,
});
const wide = plain('integer', { constraints: { wide: true } });
const note = entityDescriptor('desk.note', {
  title: plain('string'),
  price: plain('decimal'),
  wide,
  mail: fieldDescriptor('string', { personal: ['eq'] }),
  pin: fieldDescriptor('string', { hidden: true }),
  seal: plain('secret', { sealed: true }),
  meta: plain('json'),
  tags: plain('set', { inner: plain('string') }),
  prices: plain('list', { inner: plain('decimal') }),
  wides: plain('list', { inner: wide }),
});

test('the export reads a field by the form its values have in a row on the wire', () => {
  const names = [...Object.keys(note.fields), 'id', 'archivedAt', 'meta.colour'];
  expect(Object.fromEntries(names.map((name) => [name, exportKindOf(note, name)]))).toEqual({
    title: 'string',
    price: 'decimal',
    wide: 'wide',
    mail: 'personal',
    pin: 'absent',
    seal: 'absent',
    meta: 'json',
    tags: 'set',
    prices: 'decimal',
    wides: 'wide',
    id: undefined,
    archivedAt: undefined,
    'meta.colour': 'absent',
  });
  expect(exportKindOf(undefined, 'title')).toBeUndefined();
});
