import { defineReaction, type Id, within } from '@keelwerk/core';
import { authBase } from '../../../base.ts';
import { whenAccounts } from '../condition.ts';

/**
 * With accounts selected, a passkey carries the profile id of its subject, as a password credential
 * does after sign-up, so a deactivated profile's sessions of that passkey are refused (17.2.1). The
 * subject of a person who signed in with a session is the id of their profile; when no profile has
 * that id the passkey carries none. The write is a base action's, which has no `profileId`, so the
 * reaction sets it in the same unit.
 */
export const linkPasskeyProfile = defineReaction(within(authBase, whenAccounts), {
  on: 'auth.credential.created',
  timing: 'inline',
  *react(event, ctx) {
    if (event.state.kind !== 'passkey' || event.state.profileId !== undefined) return [];
    const profileId = event.state.subject as string as Id<'accounts.profile'>;
    const profile = yield* ctx.load.accounts.profile.byId(profileId);
    if (profile === undefined) return [];
    const row = yield* ctx.load.auth.credential.byId(event.state.id);
    return row === undefined ? [] : [ctx.write.auth.credential.update(row, { profileId })];
  },
});
