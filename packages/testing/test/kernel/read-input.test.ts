import { expect, test } from 'vitest';
import { readAnswers, readInputAnswers } from './support/read-input-kit.ts';

test.each(['memory', 'pglite'] as const)(
  "a rule's when reads the input of the call in the rows the read shows, stored and in process, on %s",
  { timeout: 90_000 },
  async (adapter) => {
    expect(await readAnswers({ adapter })).toEqual(readInputAnswers);
  },
);
