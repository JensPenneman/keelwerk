import { expect, test } from 'vitest';
import { decimalAnswer, decimalAnswers, decimalValues } from './support/decimal-rules-kit.ts';

test.each(['memory', 'pglite'] as const)(
  'a rule over a decimal selects by its value, plain or personal, stored or in process, on %s',
  { timeout: 90_000 },
  async (adapter) => {
    const answers = await decimalAnswers({ adapter });
    for (const [value, label] of decimalValues) {
      expect({ value, ...(await answers(value)) }).toEqual({ value, ...decimalAnswer(label) });
    }
  },
);
