import { describe, expect, test } from 'vitest';
import { initNamesOf } from '../src/commands/init/init-names-of.ts';

describe('the names init gives a project', () => {
  test('2026-shop gives shop', () => {
    expect(initNamesOf('/work/2026-shop', {})).toEqual({
      scope: '@shop',
      project: 'shop',
      app: 'shop',
      module: 'starter',
    });
  });

  test('--app given: the flag wins and 2026-shop as directory still names the project shop', () => {
    expect(initNamesOf('/work/2026-shop', { app: 'api' })).toEqual({
      scope: '@shop',
      project: 'shop',
      app: 'api',
      module: 'starter',
    });
  });

  test('all digits gives project', () => {
    expect(initNamesOf('/work/2026', { scope: '@acme', app: 'api' })).toEqual({
      scope: '@acme',
      project: 'project',
      app: 'api',
      module: 'starter',
    });
  });
});
