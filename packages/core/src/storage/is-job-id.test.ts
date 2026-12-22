import { expect, test } from 'vitest';

import { isJobId } from './is-job-id.ts';

test('accepts 1 and 9223372036854775807', () => {
  expect(isJobId('1')).toBe(true);
  expect(isJobId('9223372036854775807')).toBe(true);
});

test('refuses 0, 01, -1, 1.5, abc, empty and 9223372036854775808', () => {
  for (const text of ['0', '01', '-1', '1.5', 'abc', '', '9223372036854775808']) {
    expect(isJobId(text)).toBe(false);
  }
});
