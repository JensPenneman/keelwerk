import type { WireError } from '@keelwerk/core';
import { RetryableUnitError } from '@keelwerk/core';
import { expect, test, vi } from 'vitest';
import { dummyDb } from '../../test/support/dummy-db.ts';
import { fixedInstant } from '../../test/support/fixed-instant.ts';
import { namespaceRef } from '../../test/support/namespace-ref.ts';
import { testClock } from '../../test/support/test-clock.ts';
import { sqlCommitBuffer } from './sql-commit-buffer.ts';
import { sqlEntityIndex } from './sql-entity-index.ts';
import { sqlJobStore } from './sql-job-store.ts';
import { sqlUnitContext } from './sql-unit-context.ts';

const discarded: WireError = {
  kind: 'unavailable',
  code: 'core.unavailable',
  message: 'discarded',
  retryable: true,
  requestId: 'r',
};

test('replay and discard map a failed statement as the other members do: a serialization failure is the retryable unit error', async () => {
  const db = dummyDb();
  vi.spyOn(db, 'executeQuery').mockRejectedValue(
    Object.assign(new Error('could not serialize access'), { code: '40001' }),
  );
  const store = sqlJobStore(
    sqlUnitContext({
      namespace: namespaceRef,
      scope: {
        level: 'tenant',
        backendId: '00000000-0000-4000-8000-0000000000b1',
        tenantId: '00000000-0000-4000-8000-0000000000a1',
      },
      readOnly: false,
      deploymentId: '00000000-0000-4000-8000-0000000000d1',
      clock: testClock(fixedInstant),
      keyWrapper: undefined,
      entities: sqlEntityIndex(),
      db,
    }),
    sqlCommitBuffer(),
  );
  await expect(store.replay('1')).rejects.toBeInstanceOf(RetryableUnitError);
  await expect(store.discard('1', discarded)).rejects.toBeInstanceOf(RetryableUnitError);
});
