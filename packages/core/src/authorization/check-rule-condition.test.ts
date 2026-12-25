import { describe, expect, test } from 'vitest';
import { entityDescriptor, fieldDescriptor } from '../../test/authorization/fixtures.ts';
import type { Condition } from '../conditions/condition.ts';
import { checkRuleCondition } from './check-rule-condition.ts';

const offer = entityDescriptor('shop.offer', {
  price: fieldDescriptor('decimal'),
  fee: fieldDescriptor('decimal', { personal: ['eq'] }),
  label: fieldDescriptor('string'),
});
const check = (condition: Condition) => () => checkRuleCondition('shop.r', offer, condition);
const refusal = {
  code: 'core.internal',
  message:
    'Rule "shop.r" compares the decimal field "price" with a value that is no plain decimal: a text of digits with an optional sign and one optional point, such as "1000.00".',
};

describe('the values of a rule over a decimal field', () => {
  test.each(['10', '10.00', '+10', '-1.5', '010', '.5', '10.', '-0', '10.00004'])(
    '%s is a plain decimal',
    (value) => {
      expect(check({ op: 'lte', field: 'price', value })).not.toThrow();
      expect(check({ op: 'nin', field: 'price', value: [value] })).not.toThrow();
    },
  );

  test.each([
    '1e3',
    ' 10',
    '10 ',
    '10\n',
    '1_0',
    '1,5',
    '0x10',
    'NaN',
    'Infinity',
    '',
    '.',
    '-',
    10,
  ])('%j is refused in every position of the condition', (value) => {
    const compared: Condition = { op: 'lte', field: 'price', value };
    expect(check(compared)).toThrow(expect.objectContaining(refusal));
    expect(check({ op: 'in', field: 'price', value: ['10', value] })).toThrow(
      expect.objectContaining(refusal),
    );
    expect(check({ op: 'not', condition: { op: 'or', conditions: [compared] } })).toThrow(
      expect.objectContaining(refusal),
    );
    expect(check({ op: 'eq', field: 'fee', value })).toThrow(/decimal field "fee"/);
  });

  test('an empty list, a test for a value and a text field take what they are given', () => {
    expect(check({ op: 'in', field: 'price', value: [] })).not.toThrow();
    expect(check({ op: 'isNull', field: 'price', value: true })).not.toThrow();
    expect(check({ op: 'eq', field: 'label', value: '1e3' })).not.toThrow();
  });
});
