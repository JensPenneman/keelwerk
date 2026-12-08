import { describe, expect, test } from 'vitest';
import { user } from '../../test/invoker/invoker-kit.ts';
import { deniedRegistry, entity, setup } from '../../test/invoker/live-kernel-kit.ts';
import { createLivePokesView } from './create-live-pokes-view.ts';

describe('the pokes view of a subscriber', () => {
  test('names the entity a deny bound to X would hide, over Y but not without a transport', async () => {
    const { env, open } = setup({}, deniedRegistry);
    const session = open(user('ada'));
    const details = env.sessions.detailsOf(session);
    const action = deniedRegistry.actions.get(`${entity}.watch`);
    if (details === undefined || action === undefined) throw new Error('the fixture is wrong');
    const over = async (transport: string | null) =>
      (await createLivePokesView(env, session, details, action, session, transport)).entities;
    expect([...(await over('y'))]).toContain(entity);
    expect([...(await over(null))]).not.toContain(entity);
  });
});
