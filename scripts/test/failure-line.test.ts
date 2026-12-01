import { expect, test } from 'vitest';
import { failureLine } from '../failure-line.ts';

const pointer =
  'npm error A complete log of this run can be found in: /home/runner/.npm/_logs/1.log';

test('the error code line and the next error line, never the pointer to the log', () => {
  const output = [
    'npm verbose cli /usr/bin/node',
    'npm error code E403',
    'npm error 403 Forbidden - PUT https://registry.npmjs.org/-/stage/package/@x%2fa',
    'npm error',
    pointer,
  ].join('\n');
  expect(failureLine(output)).toBe(
    'npm error code E403 / npm error 403 Forbidden - PUT https://registry.npmjs.org/-/stage/package/@x%2fa',
  );
  expect(failureLine(`npm error code E401\n${pointer}\n`)).toBe('npm error code E401');
});

test('without a code line the first other error line, never the pointer', () => {
  expect(failureLine(`npm error\nnpm error Something broke\nnpm error more\n${pointer}\n`)).toBe(
    'npm error Something broke',
  );
});

test('without an npm error line the last line, and without any line no output', () => {
  expect(failureLine('first\nE400 bad tarball\n\n')).toBe('E400 bad tarball');
  expect(failureLine(' \n')).toBe('no output');
  expect(failureLine('')).toBe('no output');
});
