import { describe, expect, test } from 'vitest';
import { sessionEvents } from '../src/conditional/when-live/actions/session-events.ts';

/** The mapper `sessionEvents` hands to the live module, taken from the source it builds over a stand-in feed. */
function mapperOf(): (change: unknown) => unknown {
  const feed = { kind: 'liveSource' };
  const ctx = { principal: { subject: 'sub_1' }, live: { entity: () => feed } };
  const { source } = sessionEvents.spec as unknown as { source: (...args: unknown[]) => unknown };
  const built = source({}, ctx, undefined);
  return (built as { map: (change: unknown) => unknown }).map;
}

const row = { subject: 'sub_1' };

describe("what auth.sessionEvents streams from a change of the caller's own sessions", () => {
  const map = mapperOf();

  test('a created session streams created', () => {
    expect(map({ type: 'created', id: 'sess_1', version: 1, row })).toEqual({
      sessionId: 'sess_1',
      kind: 'created',
    });
  });

  test('extending a session does not stream revoked: it streams nothing', () => {
    expect(map({ type: 'changed', id: 'sess_1', version: 2, row })).toBeUndefined();
  });

  test('revoking streams revoked', () => {
    const revoked = { ...row, revokedAt: Temporal.Instant.from('2026-11-05T09:00:00Z') };
    expect(map({ type: 'changed', id: 'sess_1', version: 2, row: revoked })).toEqual({
      sessionId: 'sess_1',
      kind: 'revoked',
    });
  });

  test('a removed session streams nothing', () => {
    expect(map({ type: 'removed', id: 'sess_1', reason: 'erased' })).toBeUndefined();
  });
});
