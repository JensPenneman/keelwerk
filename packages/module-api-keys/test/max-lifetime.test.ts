import { describe, expect, onTestFinished, test } from 'vitest';
import { createKey, keyOwner } from './support/api-key-calls.ts';
import {
  type BootedApiKeys,
  bootApiKeys,
  bootedAt,
  type KeysStorage,
} from './support/boot-api-keys.ts';

const days = (count: number): Temporal.Instant => bootedAt.add({ hours: 24 * count });

describe.each(['memory', 'pglite'] as const)(
  'the maximum key lifetime on %s',
  (kind: KeysStorage) => {
    const timeout = kind === 'pglite' ? 60_000 : 10_000;

    async function boot(maxLifetimeDays?: number): Promise<BootedApiKeys> {
      const app = await bootApiKeys(
        kind,
        maxLifetimeDays === undefined ? {} : { config: { 'api-keys': { maxLifetimeDays } } },
      );
      onTestFinished(() => app.runtime.stop());
      return app;
    }

    async function refusal(app: BootedApiKeys, expiresAt: Temporal.Instant) {
      const answer = await app
        .as(keyOwner)
        .attempt('api-keys.create', { label: 'laptop', scopes: ['read'], expiresAt });
      if (answer.ok) throw new Error('the expiry was accepted');
      return answer.error;
    }

    test('a key created without an expiry expires 366 days after its creation, in the answer and in the row', {
      timeout,
    }, async () => {
      const app = await boot();
      const created = await createKey(app, { scopes: ['read'] });
      const expected = days(366).toString();
      expect(String(created.expiresAt)).toBe(expected);
      expect(String((await app.row(created.id))?.expiresAt)).toBe(expected);
    });

    test('an expiry exactly 366 days ahead is accepted and one second more is a validation error on expiresAt', {
      timeout,
    }, async () => {
      const app = await boot();
      const accepted = await createKey(app, { scopes: ['read'], expiresAt: days(366) });
      expect(String(accepted.expiresAt)).toBe(days(366).toString());
      const error = await refusal(app, days(366).add({ seconds: 1 }));
      expect(error.kind).toBe('validation');
      expect(error.issues?.[0]?.path).toEqual(['expiresAt']);
      const listed = await app.as(keyOwner).attempt('api-keys.key.query', {});
      if (!listed.ok) throw listed.error;
      expect(listed.value.items).toHaveLength(1);
    });

    test('a past expiry is still a validation error on expiresAt', { timeout }, async () => {
      const app = await boot();
      const error = await refusal(app, bootedAt);
      expect(error.kind).toBe('validation');
      expect(error.issues?.[0]?.path).toEqual(['expiresAt']);
    });

    test('a backend configured with 30 days gives 30 days and refuses 30 days and one second', {
      timeout,
    }, async () => {
      const app = await boot(30);
      const created = await createKey(app, { scopes: ['read'] });
      expect(String(created.expiresAt)).toBe(days(30).toString());
      const error = await refusal(app, days(30).add({ seconds: 1 }));
      expect(error.kind).toBe('validation');
      expect(error.issues?.[0]?.path).toEqual(['expiresAt']);
    });
  },
);
