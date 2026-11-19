import { describe, expect, test } from 'vitest';
import type { QueuePause } from '../jobs/queue-pause.ts';
import { queuePaused } from './queue-paused.ts';

const by = { kind: 'operator', id: 'op-1', via: 'socket' } as const;
const first = '00000000-0000-4000-8000-000000000001';
const second = '00000000-0000-4000-8000-000000000002';

function row(over: Partial<QueuePause>): QueuePause {
  return {
    namespaceId: null,
    queue: 'commands',
    scopeId: null,
    pausedBy: by,
    reason: 'maintenance',
    pausedAt: Temporal.Instant.from('2026-11-19T10:00:00Z'),
    ...over,
  };
}

describe('queuePaused', () => {
  test('no rows pause nothing', () => {
    expect(queuePaused([], 'commands', 'ns-1')).toEqual({ whole: false, scopes: [] });
  });

  test('a row of another queue or another namespace does not match', () => {
    const rows = [
      row({ queue: 'effects' }),
      row({ namespaceId: 'ns-2' }),
      row({ namespaceId: 'ns-2', scopeId: first }),
    ];
    expect(queuePaused(rows, 'commands', 'ns-1')).toEqual({ whole: false, scopes: [] });
  });

  test('a null-namespace row matches a namespace id it never named', () => {
    expect(queuePaused([row({ scopeId: first })], 'commands', 'ns-9')).toEqual({
      whole: false,
      scopes: [first],
    });
  });

  test('a null-scope row, of the namespace or of every namespace, gives whole', () => {
    expect(queuePaused([row({})], 'commands', 'ns-1')).toEqual({ whole: true, scopes: [] });
    expect(
      queuePaused([row({ namespaceId: 'ns-1' }), row({ scopeId: first })], 'commands', 'ns-1'),
    ).toEqual({ whole: true, scopes: [] });
  });

  test('scope rows are sorted and without repeats', () => {
    const rows = [
      row({ namespaceId: 'ns-1', scopeId: second }),
      row({ scopeId: first }),
      row({ namespaceId: 'ns-1', scopeId: first }),
    ];
    expect(queuePaused(rows, 'commands', 'ns-1')).toEqual({
      whole: false,
      scopes: [first, second],
    });
  });
});
