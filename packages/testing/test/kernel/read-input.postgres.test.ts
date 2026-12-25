import { postgresAdapter } from '@keelwerk/adapter-postgres';
import { expect, test } from 'vitest';
import { createTestDatabase } from '../support/create-test-database.ts';
import { readAnswers, readInputAnswers } from './support/read-input-kit.ts';

test("on PostgreSQL, a rule's when reads the input of the call in the rows the read shows, stored and in process", {
  timeout: 180_000,
}, async () => {
  const database = await createTestDatabase('read_input');
  const external = {
    factory: postgresAdapter({ ownerUrl: database.adminUrl }),
    url: database.appUrl,
  };
  expect(await readAnswers({ external })).toEqual(readInputAnswers);
});
