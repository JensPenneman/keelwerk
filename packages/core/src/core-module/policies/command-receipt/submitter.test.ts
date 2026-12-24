import { expect, test } from 'vitest';
import { appOf } from '../../../../test/registry-kit.ts';
import { buildRegistry } from '../../../registry/build-registry.ts';

test('the receipt rule admits every principal kind but the anonymous one', () => {
  const entry = buildRegistry(appOf([])).rules.get('core.commandReceipt.submitter');
  expect(entry?.principal).toEqual(['user', 'service', 'operator', 'system']);
});
