import { postgresAdapter } from '@keelwerk/adapter-postgres';
import { expect, test } from 'vitest';
import { createTestDatabase } from '../support/create-test-database.ts';
import { decimalAnswer, decimalAnswers, decimalValues } from './support/decimal-rules-kit.ts';

test('on PostgreSQL, a rule over a decimal selects by its value, plain or personal, stored or in process', {
  timeout: 180_000,
}, async () => {
  const database = await createTestDatabase('decimal_rules');
  const answers = await decimalAnswers({
    external: { factory: postgresAdapter({ ownerUrl: database.adminUrl }), url: database.appUrl },
  });
  for (const [value, label] of decimalValues) {
    expect({ value, ...(await answers(value)) }).toEqual({ value, ...decimalAnswer(label) });
  }
});
