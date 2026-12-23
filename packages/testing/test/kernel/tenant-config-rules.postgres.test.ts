import { postgresAdapter } from '@keelwerk/adapter-postgres';
import { describe, expect, test } from 'vitest';
import { createTestDatabase } from '../support/create-test-database.ts';
import {
  bootRules,
  getAroundSet,
  getCases,
  setCases,
  threeSets,
} from './support/tenant-config-rules-kit.ts';

let databases = 0;
async function onPostgres(specs: Parameters<typeof bootRules>[0]) {
  databases += 1;
  const database = await createTestDatabase(`tenant_config_rules_${databases}`);
  return bootRules(specs, {
    external: { factory: postgresAdapter({ ownerUrl: database.adminUrl }), url: database.appUrl },
  });
}

describe('on PostgreSQL, the rules on the config entity judge the stored notice row (G10)', () => {
  test.each(setCases)(
    '%s: a set refused before the store stores nothing',
    { timeout: 180_000 },
    async (_name, specs, answers, greeting) => {
      expect(await threeSets(await onPostgres(specs))).toEqual({ answers, greeting });
    },
  );

  test.each(getCases)(
    'config.get, %s: before a set, then after one',
    { timeout: 180_000 },
    async (_name, specs, answers) => {
      expect(await getAroundSet(await onPostgres(specs))).toEqual(answers);
    },
  );
});
